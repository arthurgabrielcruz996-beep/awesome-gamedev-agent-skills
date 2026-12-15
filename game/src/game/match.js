import * as THREE from 'three'
import {
  FIELD,
  BALL,
  SHOTS,
  SHOT_ORDER,
  DIFFICULTY,
  FORMATION,
  HALF_SECONDS,
  TRAINING_SECONDS,
} from './constants'
import { buildStadium } from './pitch'
import {
  createBall,
  stepBall,
  solveArc,
  shotVelocity,
  predictTrajectory,
  simulateAtGoalX,
  updateBallVisual,
} from './ball'
import { createPlayerObject, animatePlayer } from './player'
import { createInput } from './input'
import { updateAI } from './ai'
import { audio } from './audio'
import { narrator } from './narration'
import { clamp, damp, lerp, rand, dist } from '../lib/utils'

const FINTA_LABEL = { elastico: 'Elástico', chapeu: 'Chapéu', corte: 'Corte seco' }

export function createMatch({ canvas, config, onHud, onEvent, onEnd }) {
  const diff = DIFFICULTY[config.difficulty] || DIFFICULTY.profissional
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 420)
  buildStadium(scene)

  const ballObj = createBall(scene)
  const ball = {
    pos: new THREE.Vector3(0, BALL.radius, 0),
    vel: new THREE.Vector3(),
    spin: new THREE.Vector3(),
    lastTouch: null,
    lastTouchSide: null,
    ...ballObj,
  }

  const homeColors = config.homeColors || config.homeTeam.colors
  const awayColors = config.awayColors || config.awayTeam.colors

  function buildSide(team, side, colors) {
    const dir = side === 'home' ? 1 : -1
    const players = team.squad.map((info, i) => {
      const isGK = i === 0
      const obj = createPlayerObject({ colors, isGK, index: i + (side === 'home' ? 0 : 5) })
      scene.add(obj.group)
      const f = FORMATION[i]
      return {
        ...obj,
        id: `${side}-${i}`,
        side,
        dir,
        team,
        index: i,
        isGK,
        name: info.name,
        number: info.number,
        posName: info.pos,
        form: { x: f[0], z: f[1] },
        pos: { x: 0, z: 0 },
        vel: { x: 0, z: 0 },
        facing: { x: dir, z: 0 },
        baseSpeed: 6.05 + (team.rating - 75) * 0.045 + (isGK ? -0.75 : 0) + (i === 9 ? 0.28 : 0),
        stamina: 100,
        touchCd: 0,
        actionCd: 0,
        decideCd: 0,
        receiveTimer: 0,
        diveAmt: 0,
        diveSide: 1,
        shotSeen: false,
        reactCd: 0,
        predZ: null,
        phase: Math.random() * 6,
        aiTarget: { x: 0, z: 0 },
        aiSprint: false,
        holdTarget: { x: 0, z: 0 },
        disabled: false,
      }
    })
    return {
      side,
      team,
      dir,
      colors,
      players,
      score: 0,
      stats: {
        shots: 0,
        onTarget: 0,
        goals: 0,
        passes: 0,
        tackles: 0,
        fintas: 0,
        saves: 0,
        goalsByType: {},
        userGoals: 0,
        userAssists: 0,
        userGoalsByType: {},
      },
    }
  }

  const home = buildSide(config.homeTeam, 'home', homeColors)
  const away = buildSide(config.awayTeam, 'away', awayColors)
  const avatarIndex = clamp(config.avatarIndex ?? 9, 1, 10)
  const avatar = home.players[avatarIndex]
  const lockAvatar = !!config.lockAvatar

  const input = createInput(window)

  const state = {
    phase: 'kickoff',
    phaseTimer: 1.8,
    half: 1,
    elapsed: 0,
    time: 0,
    paused: false,
    ended: false,
    charging: false,
    charge: 0,
    shotType: 'colocada',
    aim: 0,
    selected: lockAvatar ? avatar : home.players[9],
    possession: { home: 0, away: 0 },
    feed: [],
    trauma: 0,
    goals: [],
    lastPasser: null,
    lastPassTime: -99,
    lastShot: null,
    training: config.training || null,
    trainingTime: config.training?.duration || TRAINING_SECONDS,
    trainingScore: 0,
    trainingResetTimer: 0,
    targetIndex: 0,
    goalTimer: 0,
    goalSide: 'home',
    timeScale: 1,
    halfSeconds: config.halfSeconds || HALF_SECONDS,
    lastHud: 0,
    restartTaker: null,
    restartPoint: null,
    finished: false,
    inputTarget: { x: 0, z: 0 },
    inputSprint: false,
  }

  if (config.startScore) {
    home.score = config.startScore.home || 0
    away.score = config.startScore.away || 0
  }

  // ---------- selection ring ----------
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.5, 0.68, 36),
    new THREE.MeshBasicMaterial({ color: '#c8ff3d', transparent: true, opacity: 0.8, side: THREE.DoubleSide })
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.04
  scene.add(ring)

  // ---------- trajectory preview ----------
  const trajGeo = new THREE.BufferGeometry()
  trajGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(150 * 3), 3))
  const trajLine = new THREE.Line(
    trajGeo,
    new THREE.LineBasicMaterial({ color: '#c8ff3d', transparent: true, opacity: 0.9 })
  )
  trajLine.frustumCulled = false
  trajLine.visible = false
  scene.add(trajLine)

  // ---------- training targets ----------
  const targetMats = []
  const targetMeshes = []
  if (state.training) {
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const w = FIELD.goalW / 3 - 0.06
        const h = FIELD.goalH / 2 - 0.06
        const mat = new THREE.MeshBasicMaterial({
          color: '#3fe0ff',
          transparent: true,
          opacity: 0.07,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
        mesh.rotation.y = -Math.PI / 2
        mesh.position.set(FIELD.halfL - 0.06, (row + 0.5) * (FIELD.goalH / 2), -FIELD.goalW / 2 + (col + 0.5) * (FIELD.goalW / 3))
        scene.add(mesh)
        targetMats.push(mat)
        targetMeshes.push(mesh)
      }
    }
  }

  // ---------- confetti ----------
  const CONFETTI = 240
  const confettiPos = new Float32Array(CONFETTI * 3)
  const confettiCol = new Float32Array(CONFETTI * 3)
  const confettiVel = new Float32Array(CONFETTI * 3)
  let confettiLife = 0
  const confettiGeo = new THREE.BufferGeometry()
  confettiGeo.setAttribute('position', new THREE.BufferAttribute(confettiPos, 3))
  confettiGeo.setAttribute('color', new THREE.BufferAttribute(confettiCol, 3))
  const confetti = new THREE.Points(
    confettiGeo,
    new THREE.PointsMaterial({ size: 0.24, vertexColors: true, transparent: true, opacity: 0.95 })
  )
  confetti.visible = false
  confetti.frustumCulled = false
  scene.add(confetti)

  const palette = ['#c8ff3d', '#3fe0ff', '#ff4d8d', '#ffd166', '#ffffff']

  function spawnConfetti() {
    const gx = state.goalSide === 'home' ? FIELD.halfL : -FIELD.halfL
    for (let i = 0; i < CONFETTI; i++) {
      confettiPos[i * 3] = gx + rand(-5, 5)
      confettiPos[i * 3 + 1] = rand(0.5, 5)
      confettiPos[i * 3 + 2] = rand(-5, 5)
      confettiVel[i * 3] = rand(-4, 4)
      confettiVel[i * 3 + 1] = rand(2, 9)
      confettiVel[i * 3 + 2] = rand(-4, 4)
      const c = new THREE.Color(palette[(Math.random() * palette.length) | 0])
      confettiCol[i * 3] = c.r
      confettiCol[i * 3 + 1] = c.g
      confettiCol[i * 3 + 2] = c.b
    }
    confettiGeo.attributes.position.needsUpdate = true
    confettiGeo.attributes.color.needsUpdate = true
    confetti.visible = true
    confettiLife = 5
  }

  function updateConfetti(dt) {
    if (confettiLife <= 0) return
    confettiLife -= dt
    for (let i = 0; i < CONFETTI; i++) {
      confettiVel[i * 3 + 1] -= 5.5 * dt
      confettiPos[i * 3] += confettiVel[i * 3] * dt
      confettiPos[i * 3 + 1] += confettiVel[i * 3 + 1] * dt
      confettiPos[i * 3 + 2] += confettiVel[i * 3 + 2] * dt
    }
    confettiGeo.attributes.position.needsUpdate = true
    confetti.material.opacity = clamp(confettiLife / 2, 0, 1)
    if (confettiLife <= 0) confetti.visible = false
  }

  // ---------- helpers ----------
  function formationPos(p) {
    if (p.isGK) return { x: -p.dir * FIELD.halfL + p.dir * 0.9, z: 0 }
    const progress = p.dir > 0 ? (ball.pos.x + FIELD.halfL) / FIELD.length : (FIELD.halfL - ball.pos.x) / FIELD.length
    const shift = clamp((progress - 0.5) * 0.3, -0.05, 0.2)
    const fx = clamp(p.form.x + shift, 0.02, 0.94)
    const x = -p.dir * FIELD.halfL + p.dir * fx * FIELD.length
    const z = p.form.z * (FIELD.halfW - 6) + clamp(ball.pos.z * 0.1, -4, 4)
    return { x, z }
  }

  function currentMinute() {
    if (state.training) return Math.max(0, Math.ceil(state.trainingTime))
    const m = Math.floor((state.elapsed / state.halfSeconds) * 45)
    return state.half === 1 ? Math.min(45, m) : Math.min(90, 45 + m)
  }

  function emit(text, kind = 'info') {
    state.feed.push({ id: `${state.time}-${Math.random()}`, text, kind })
    if (state.feed.length > 8) state.feed.shift()
    onEvent?.({ text, kind })
  }

  function addShake(amount) {
    state.trauma = Math.min(1, state.trauma + amount)
  }

  function getPossessor() {
    let best = null
    let bestD = 1.95
    if (ball.pos.y > 1.7) return null
    if (ball.vel.length() > 15) return null
    for (const side of [home, away]) {
      for (const p of side.players) {
        if (p.disabled) continue
        const d = Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z)
        if (d < bestD) {
          bestD = d
          best = p
        }
      }
    }
    return best
  }

  function canKick(p) {
    if (!p) return false
    return Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z) < 2.6 && ball.pos.y < 2.2
  }

  function defaultAim(p) {
    const gk = (p.side === 'home' ? away : home).players[0]
    if (gk.pos.z > 0.4) return -0.8
    if (gk.pos.z < -0.4) return 0.8
    return p.pos.z > 0 ? -0.8 : 0.8
  }

  // Calcula a mira compensando a curva do efeito: o alvo desejado é o ponto
  // onde a bola deve cruzar a linha, então o disparo é corrigido pela deriva
  // que o spin provoca até o gol.
  function planShot(p, type, charge, aim, spread) {
    const goalX = p.dir * FIELD.halfL
    const wantedZ = clamp(aim * (FIELD.goalW / 2 - 1.1), -FIELD.goalW / 2 + 0.6, FIELD.goalW / 2 - 0.6)
    const power = clamp(0.45 + charge * 0.55, 0, 1)
    const speed = lerp(type.speed[0], type.speed[1], power)
    const spin = new THREE.Vector3(0, -Math.sign(wantedZ || 0.01) * p.dir * type.spin, 0)
    let aimZ = wantedZ
    for (let i = 0; i < 3; i++) {
      const probe = new THREE.Vector3(goalX, type.height, aimZ)
      const probeVel = solveArc(ball.pos, probe, speed, type.highArc)
      const hit = simulateAtGoalX(ball.pos, probeVel, spin, goalX)
      const err = hit.z - wantedZ
      if (Math.abs(err) < 0.02) break
      aimZ = clamp(aimZ - err * 0.9, -FIELD.goalW / 2 + 0.3, FIELD.goalW / 2 - 0.3)
    }
    const target = new THREE.Vector3(goalX, type.height, aimZ)
    const vel = shotVelocity(ball.pos, target, speed, type.highArc, spread)
    return { vel, spin, speed, target, wantedZ }
  }

  function choosePassTarget(p, through = false) {
    const side = p.side === 'home' ? home : away
    const opp = side.side === 'home' ? away : home
    let best = null
    let bestScore = -Infinity
    for (const m of side.players) {
      if (m === p || m.isGK || m.disabled) continue
      const dx = m.pos.x - p.pos.x
      const dz = m.pos.z - p.pos.z
      const d = Math.hypot(dx, dz)
      if (d < 4 || d > (through ? 46 : 34)) continue
      const forward = dx * p.dir
      if (through && forward < 5) continue
      let open = 22
      for (const o of opp.players) {
        if (o.isGK) continue
        const t = clamp(((o.pos.x - p.pos.x) * dx + (o.pos.z - p.pos.z) * dz) / (d * d), 0, 1)
        const px = p.pos.x + dx * t
        const pz = p.pos.z + dz * t
        open = Math.min(open, Math.hypot(o.pos.x - px, o.pos.z - pz))
      }
      const goalProx = (p.dir * FIELD.halfL - m.pos.x) * p.dir
      const score = open * 1.7 + forward * 0.32 - Math.abs(d - 16) * 0.12 + (through ? Math.max(0, 34 - goalProx) * 0.28 : 0)
      if (score > bestScore) {
        bestScore = score
        best = m
      }
    }
    return best
  }

  function pass(p, opts = {}) {
    if (!p || p.kickCd > 0) return
    const mate = choosePassTarget(p, !!opts.through)
    if (!mate) return
    const lead = 0.42
    const target = new THREE.Vector3(mate.pos.x + mate.vel.x * lead, 0.2, mate.pos.z + mate.vel.z * lead)
    const d = Math.hypot(target.x - ball.pos.x, target.z - ball.pos.z)
    const speed = clamp(d * 1.55, 9, opts.through ? 30 : 26)
    const vel = solveArc(ball.pos, target, speed, false)
    const err = ((Math.random() * 2 - 1) * diff.passError * 40 * Math.PI) / 180
    const cos = Math.cos(err)
    const sin = Math.sin(err)
    ball.vel.set(vel.x * cos - vel.z * sin, vel.y, vel.x * sin + vel.z * cos)
    ball.spin.set(0, 0, 0)
    ball.lastTouch = p
    ball.lastTouchSide = p.side
    state.lastPasser = p
    state.lastPassTime = state.time
    mate.receiveTimer = 1.1
    const side = p.side === 'home' ? home : away
    side.stats.passes++
    p.kickCd = 0.28
    audio.kick(0.35)
    if (!lockAvatar && p === state.selected) state.selected = mate
    emit(`${opts.through ? 'Lançamento' : 'Passe'} de ${p.name}`, 'pass')
  }

  function shoot(p, opts = {}) {
    if (!p || p.kickCd > 0 || state.phase !== 'playing') return
    let typeId = opts.type
    let charge = opts.charge
    if (opts.auto) {
      const roll = Math.random()
      typeId = roll < 0.42 ? 'colocada' : roll < 0.62 ? 'trivela' : roll < 0.78 ? 'cavadinha' : 'superchute'
      charge = rand(0.55, 0.95)
    }
    typeId = typeId || state.shotType
    const type = SHOTS[typeId] || SHOTS.colocada
    if (charge === undefined) charge = state.charge
    charge = clamp(charge, 0, 1)

    let aim = opts.aim
    if (aim === undefined) {
      aim = opts.auto ? defaultAim(p) : state.aim
    }

    let pressure = 0
    const opp = p.side === 'home' ? away : home
    for (const o of opp.players) {
      if (Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < 2.2) {
        pressure = 1.8
        break
      }
    }
    const spread = type.spread * (1 - charge * 0.2) + pressure
    const plan = planShot(p, type, charge, aim, spread)
    const staminaFactor = p.stamina > type.stamina ? 1 : 0.88
    ball.vel.copy(plan.vel).multiplyScalar(staminaFactor)
    ball.spin.copy(plan.spin)
    ball.lastTouch = p
    ball.lastTouchSide = p.side
    ball.pos.y = Math.max(ball.pos.y, BALL.radius)

    const side = p.side === 'home' ? home : away
    side.stats.shots++
    state.lastShot = { type: type.id, player: p, time: state.time }
    p.stamina = Math.max(0, p.stamina - type.stamina)
    p.kickCd = 0.45
    p.touchCd = 0.5
    state.charging = false
    state.charge = 0
    state.aim = 0
    trajLine.visible = false

    audio.kick(0.55 + charge * 0.45)
    addShake(0.12 + charge * (type.id === 'superchute' ? 0.75 : 0.28))
    if (type.id === 'superchute') {
      audio.superShot()
      emit(narrator.superShot(p.name), 'narration')
    } else {
      emit(`${type.name} de ${p.name}!`, 'shot')
    }
  }

  function finta(p, kind) {
    if (!p || p.actionCd > 0 || state.phase !== 'playing') return
    const cost = kind === 'chapeu' ? 12 : 8
    if (p.stamina < cost) return
    if (Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z) > 2.2) return
    p.actionCd = kind === 'chapeu' ? 1.8 : 1.05
    p.stamina -= cost
    const side = p.side === 'home' ? home : away
    side.stats.fintas++
    const sign = Math.random() < 0.5 ? -1 : 1

    if (kind === 'elastico') {
      const nx = -p.facing.z * sign
      const nz = p.facing.x * sign
      p.vel.x = nx * 7.2
      p.vel.z = nz * 7.2
      p.facing.x = nx
      p.facing.z = nz
      ball.vel.set(nx * 5.6, 0.2, nz * 5.6)
    } else if (kind === 'chapeu') {
      ball.vel.set(p.facing.x * 5.2, 5.4, p.facing.z * 5.2)
      p.vel.x = p.facing.x * 9.4
      p.vel.z = p.facing.z * 9.4
    } else {
      const nx = -p.facing.z * sign
      const nz = p.facing.x * sign
      p.vel.x = nx * 8.6
      p.vel.z = nz * 8.6
      p.facing.x = nx
      p.facing.z = nz
      ball.vel.set(nx * 6.4, 0.15, nz * 6.4)
    }

    ball.pos.x = p.pos.x + p.facing.x * 0.55
    ball.pos.z = p.pos.z + p.facing.z * 0.55
    ball.pos.y = BALL.radius
    ball.spin.set(0, 0, 0)
    ball.lastTouch = p
    ball.lastTouchSide = p.side
    p.touchCd = 0.4
    audio.finta()
    addShake(0.1)
    emit(`${FINTA_LABEL[kind]} de ${p.name}!`, 'finta')
  }

  function tackle(p) {
    if (!p || p.actionCd > 0 || state.phase !== 'playing') return
    p.actionCd = 0.9
    p.stamina = Math.max(0, p.stamina - 6)
    const opp = p.side === 'home' ? away : home
    let target = null
    let bestD = 2.4
    for (const o of opp.players) {
      if (o.isGK || o.disabled) continue
      const d = Math.hypot(p.pos.x - o.pos.x, p.pos.z - o.pos.z)
      if (d < bestD) {
        bestD = d
        target = o
      }
    }
    if (!target) return
    const chance = clamp(0.35 + diff.tackle * 0.35 + (p.baseSpeed - target.baseSpeed) * 0.08, 0.2, 0.9)
    if (Math.random() < chance) {
      ball.lastTouch = p
      ball.lastTouchSide = p.side
      ball.vel.set(p.facing.x * 3.6 + rand(-1, 1), 0.6, p.facing.z * 3.6 + rand(-1, 1))
      ball.spin.set(0, 0, 0)
      p.touchCd = 0.35
      target.actionCd = 0.6
      target.vel.x *= 0.3
      target.vel.z *= 0.3
      const side = p.side === 'home' ? home : away
      side.stats.tackles++
      audio.tackle()
      addShake(0.1)
      emit(`Desarme de ${p.name}!`, 'tackle')
    } else {
      p.vel.x *= 0.25
      p.vel.z *= 0.25
    }
  }

  // ---------- reset / kickoff ----------
  function resetPositions(kickSide) {
    ball.pos.set(0, BALL.radius, 0)
    ball.vel.set(0, 0, 0)
    ball.spin.set(0, 0, 0)
    for (const side of [home, away]) {
      for (const p of side.players) {
        if (p.disabled) continue
        const f = formationPos(p)
        p.pos.x = f.x
        p.pos.z = f.z
        p.vel.x = 0
        p.vel.z = 0
        p.facing.x = side.dir
        p.facing.z = 0
        p.aiTarget = { x: f.x, z: f.z }
        p.holdTarget = { x: f.x, z: f.z }
        p.stamina = Math.min(100, p.stamina + 18)
        p.touchCd = 0
        p.kickCd = 0
      }
    }
    const taker = kickSide.players[7]
    taker.pos.x = -kickSide.dir * 1.4
    taker.pos.z = 0.5
    taker.holdTarget = { x: taker.pos.x, z: taker.pos.z }
    if (kickSide.side === 'home' && lockAvatar) {
      avatar.pos.x = -2.4
      avatar.pos.z = -0.8
      avatar.holdTarget = { x: avatar.pos.x, z: avatar.pos.z }
    }
    ball.pos.set(0, BALL.radius, 0)
    ball.vel.set(0, 0, 0)
    ball.spin.set(0, 0, 0)
    ball.lastTouch = taker
    ball.lastTouchSide = kickSide.side
    state.charging = false
    state.charge = 0
    state.aim = 0
    state.lastShot = null
    trajLine.visible = false
    if (lockAvatar) state.selected = avatar
    else if (kickSide.side === 'home') state.selected = taker
    else {
      let best = home.players[9]
      let bestD = Infinity
      for (const p of home.players) {
        if (p.isGK) continue
        const d = Math.hypot(p.pos.x - ball.pos.x, p.pos.z - ball.pos.z)
        if (d < bestD) {
          bestD = d
          best = p
        }
      }
      state.selected = best
    }
    state.inputTarget = { x: state.selected.pos.x, z: state.selected.pos.z }
  }

  function kickoff(kickSide, timer = 1.5) {
    state.phase = 'kickoff'
    state.phaseTimer = timer
    state.timeScale = 1
    resetPositions(kickSide)
    snapCamera()
    audio.whistle()
  }

  function snapCamera() {
    const focus = ball.pos
    camera.position.set(focus.x - 15.5, 12.5, focus.z * 0.42)
    camLook.set(focus.x + 9, 0.6, focus.z * 0.5)
    camera.lookAt(camLook)
  }

  // ---------- training ----------
  function pickTrainingTarget() {
    state.targetIndex = (Math.random() * 6) | 0
    targetMats.forEach((m, i) => {
      const on = i === state.targetIndex
      m.color.set(on ? '#c8ff3d' : '#3fe0ff')
      m.opacity = on ? 0.5 : 0.06
    })
  }

  function resetTrainingBall() {
    const p = avatar
    p.pos.x = FIELD.halfL - 18
    p.pos.z = rand(-7, 7)
    p.vel.x = 0
    p.vel.z = 0
    p.facing.x = 1
    p.facing.z = 0
    p.stamina = Math.min(100, p.stamina + 25)
    ball.pos.set(p.pos.x + 0.9, BALL.radius, p.pos.z)
    ball.vel.set(0, 0, 0)
    ball.spin.set(0, 0, 0)
    ball.lastTouch = p
    ball.lastTouchSide = 'home'
    state.selected = p
    state.inputTarget = { x: p.pos.x, z: p.pos.z }
    state.phase = 'playing'
    state.goalTimer = 0
    state.timeScale = 1
    state.trainingResetTimer = 0
    state.charging = false
    state.charge = 0
    snapCamera()
    pickTrainingTarget()
  }

  function setupTraining() {
    away.players.forEach((p, i) => {
      if (i > 0) {
        p.disabled = true
        p.group.visible = false
      }
    })
    home.players.forEach((p, i) => {
      if (i === 0) {
        p.pos.x = -FIELD.halfL + 5
        p.pos.z = 0
      } else if (i !== avatarIndex) {
        p.pos.x = -18 - i * 1.5
        p.pos.z = (i % 2 ? 1 : -1) * (5 + i * 1.6)
      }
      p.holdTarget = { x: p.pos.x, z: p.pos.z }
    })
    state.trainingTime = state.training.duration || TRAINING_SECONDS
    resetTrainingBall()
  }

  // ---------- scoring ----------
  function scoreGoal(scoringSide) {
    if (state.phase !== 'playing') return
    const side = scoringSide === 'home' ? home : away
    const scorer = ball.lastTouch
    const type = state.lastShot && state.time - state.lastShot.time < 6 ? state.lastShot.type : 'finalizacao'

    if (state.training) {
      const z = ball.pos.z
      const col = clamp(Math.floor((z + FIELD.goalW / 2) / (FIELD.goalW / 3)), 0, 2)
      const row = ball.pos.y > FIELD.goalH / 2 ? 1 : 0
      const idx = row * 3 + col
      const hit = idx === state.targetIndex
      state.trainingScore += hit ? 100 : 25
      emit(hit ? 'ALVO PERFEITO! +100' : 'No alvo! +25', hit ? 'goal' : 'info')
      audio.goal()
      addShake(0.4)
      state.phase = 'goal'
      state.goalTimer = 2.2
      state.timeScale = 0.45
      spawnConfetti()
      return
    }

    side.score++
    side.stats.goals++
    if (state.lastShot) side.stats.onTarget++

    if (scorer && scorer.side === side.side) {
      side.stats.goalsByType[type] = (side.stats.goalsByType[type] || 0) + 1
      if (scorer === avatar) {
        home.stats.userGoals++
        home.stats.userGoalsByType[type] = (home.stats.userGoalsByType[type] || 0) + 1
      }
      if (
        state.lastPasser &&
        state.lastPasser !== scorer &&
        state.lastPasser.side === side.side &&
        state.time - state.lastPassTime < 8
      ) {
        if (state.lastPasser === avatar) home.stats.userAssists++
      }
    }

    state.goals.push({
      side: side.side,
      scorer: scorer ? scorer.name : 'Gol contra',
      number: scorer ? scorer.number : 0,
      type,
      minute: currentMinute(),
    })

    state.phase = 'goal'
    state.goalTimer = 5
    state.goalSide = scoringSide
    state.timeScale = 0.35
    state.charging = false
    state.charge = 0
    trajLine.visible = false
    audio.goal()
    audio.cheer()
    audio.net()
    addShake(0.9)
    spawnConfetti()
    const typeName = SHOTS[type]?.name || 'Finalização'
    const scorerName = scorer ? scorer.name : side.team.name
    narrator.goal(scorerName)
    emit(`GOOOOL! ${scorerName} — ${typeName}`, 'narration')
  }

  // ---------- input ----------
  function handleInput(dt) {
    if (state.phase !== 'playing') return
    const keys = input

    // seleção automática
    if (!lockAvatar && !state.training) {
      const possessor = getPossessor()
      if (possessor && possessor.side === 'home') {
        state.selected = possessor
      } else {
        let best = state.selected
        let bestD = Math.hypot(ball.pos.x - best.pos.x, ball.pos.z - best.pos.z)
        for (const p of home.players) {
          if (p.isGK) continue
          const d = Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z)
          if (d < bestD - 1.3) {
            bestD = d
            best = p
          }
        }
        state.selected = best
      }
    }

    const up = keys.isDown('KeyW') || keys.isDown('ArrowUp')
    const down = keys.isDown('KeyS') || keys.isDown('ArrowDown')
    const left = keys.isDown('KeyA') || keys.isDown('ArrowLeft')
    const right = keys.isDown('KeyD') || keys.isDown('ArrowRight')
    const sprint = keys.isDown('ShiftLeft') || keys.isDown('ShiftRight')

    let mx = (up ? 1 : 0) - (down ? 1 : 0)
    let mz = (right ? 1 : 0) - (left ? 1 : 0)

    if (state.charging) {
      state.charge = Math.min(1, state.charge + dt / 0.85)
      state.aim = clamp(state.aim + mz * dt * 1.6, -1, 1)
      mz = 0
      mx *= 0.55
    }

    state.inputTarget = {
      x: state.selected.pos.x + mx * 8,
      z: state.selected.pos.z + mz * 8,
    }
    state.inputSprint = sprint

    for (const id of SHOT_ORDER) {
      if (keys.wasPressed(`Digit${SHOTS[id].key}`)) {
        state.shotType = id
        audio.click()
      }
    }

    if (keys.wasPressed('Space')) {
      if (canKick(state.selected)) {
        state.charging = true
        state.charge = 0
        state.aim = defaultAim(state.selected)
      } else {
        tackle(state.selected)
      }
    }
    if (state.charging && !keys.isDown('Space')) {
      if (canKick(state.selected)) shoot(state.selected)
      else {
        state.charging = false
        state.charge = 0
        trajLine.visible = false
      }
    }

    if (keys.wasPressed('KeyX')) pass(state.selected, { through: false })
    if (keys.wasPressed('KeyC')) pass(state.selected, { through: true })
    if (keys.wasPressed('KeyZ')) finta(state.selected, 'elastico')
    if (keys.wasPressed('KeyV')) finta(state.selected, 'chapeu')
    if (keys.wasPressed('KeyB')) finta(state.selected, 'corte')

    if (keys.wasPressed('KeyQ') && !lockAvatar) {
      const list = home.players.filter((p) => !p.isGK)
      const cur = list.indexOf(state.selected)
      state.selected = list[(cur + 1) % list.length]
    }

    keys.endFrame()
  }

  // ---------- physics ----------
  function updatePlayers(dt) {
    const playing = state.phase === 'playing'
    for (const side of [home, away]) {
      for (const p of side.players) {
        if (p.disabled) continue
        if (p.touchCd > 0) p.touchCd -= dt
        if (p.kickCd > 0) p.kickCd -= dt
        if (p.actionCd > 0) p.actionCd -= dt
        if (p.receiveTimer > 0) p.receiveTimer -= dt

        let target = p.aiTarget
        let sprint = p.aiSprint
        if (!playing) target = p.holdTarget
        if (playing && p === state.selected) {
          target = state.inputTarget
          sprint = state.inputSprint
        }
        if (!target) target = p.holdTarget

        const dx = target.x - p.pos.x
        const dz = target.z - p.pos.z
        const d = Math.hypot(dx, dz)
        let maxSpeed = p.baseSpeed * (sprint ? 1.27 : 1) * (p.stamina > 12 ? 1 : 0.78) * diff.aiSpeed
        if (p.isGK) maxSpeed *= diff.gk
        if (p === state.selected && state.charging) maxSpeed *= 0.5
        const desiredX = d > 0.3 ? (dx / d) * maxSpeed : 0
        const desiredZ = d > 0.3 ? (dz / d) * maxSpeed : 0
        const accel = p === state.selected ? 14 : 10
        p.vel.x = damp(p.vel.x, desiredX, accel, dt)
        p.vel.z = damp(p.vel.z, desiredZ, accel, dt)
        p.pos.x = clamp(p.pos.x + p.vel.x * dt, -FIELD.halfL - 4, FIELD.halfL + 4)
        p.pos.z = clamp(p.pos.z + p.vel.z * dt, -FIELD.halfW - 4, FIELD.halfW + 4)

        const sp = Math.hypot(p.vel.x, p.vel.z)
        if (sprint && sp > 2) p.stamina = Math.max(0, p.stamina - 9 * dt)
        else p.stamina = Math.min(100, p.stamina + 5 * dt)

        if (sp > 0.5) {
          const nx = p.vel.x / sp
          const nz = p.vel.z / sp
          p.facing.x = lerp(p.facing.x, nx, Math.min(1, 12 * dt))
          p.facing.z = lerp(p.facing.z, nz, Math.min(1, 12 * dt))
          const l = Math.hypot(p.facing.x, p.facing.z) || 1
          p.facing.x /= l
          p.facing.z /= l
        } else if (p === state.selected) {
          const bx = ball.pos.x - p.pos.x
          const bz = ball.pos.z - p.pos.z
          const l = Math.hypot(bx, bz) || 1
          p.facing.x = bx / l
          p.facing.z = bz / l
        }

        animatePlayer(p, dt)
      }
    }

    // separação simples entre jogadores
    const all = [...home.players, ...away.players].filter((p) => !p.disabled)
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i]
        const b = all[j]
        const dx = b.pos.x - a.pos.x
        const dz = b.pos.z - a.pos.z
        const d = Math.hypot(dx, dz)
        if (d > 0.001 && d < 0.82) {
          const push = (0.82 - d) / 2
          const nx = dx / d
          const nz = dz / d
          a.pos.x -= nx * push
          a.pos.z -= nz * push
          b.pos.x += nx * push
          b.pos.z += nz * push
        }
      }
    }
  }

  function updateBallTouch() {
    for (const side of [home, away]) {
      for (const p of side.players) {
        if (p.disabled || p.touchCd > 0) continue
        const dx = ball.pos.x - p.pos.x
        const dz = ball.pos.z - p.pos.z
        const d = Math.hypot(dx, dz)
        if (d > 1.08 || ball.pos.y > 1.55) continue

        if (p.isGK) {
          if (d < 0.8 && ball.pos.y < 2.3) {
            const speed = Math.hypot(ball.vel.x, ball.vel.z)
            if (speed > 6) {
              side.stats.saves++
              if (state.lastShot) {
                const shooting = p.side === 'home' ? away : home
                shooting.stats.onTarget++
              }
              ball.vel.x = p.dir * rand(7, 13)
              ball.vel.z = rand(-6, 6)
              ball.vel.y = rand(1.5, 3.5)
              audio.save()
              addShake(0.2)
              emit(`Defesa de ${p.name}!`, 'save')
            } else {
              ball.vel.set(p.dir * 8, 0.4, rand(-2, 2))
            }
            ball.spin.set(0, 0, 0)
            ball.lastTouch = p
            ball.lastTouchSide = p.side
            p.touchCd = 0.9
            p.diveAmt = 0.9
            p.diveSide = Math.sign(dx || 1)
            state.lastShot = null
          }
          continue
        }

        const ahead = dx * p.facing.x + dz * p.facing.z
        if (ahead < -0.25) continue
        const sp = Math.hypot(p.vel.x, p.vel.z)

        // Carregando o chute: a bola fica colada no pé.
        if (p === state.selected && state.charging) {
          ball.pos.x = p.pos.x + p.facing.x * 0.55
          ball.pos.z = p.pos.z + p.facing.z * 0.55
          ball.pos.y = BALL.radius
          ball.vel.set(0, 0, 0)
          ball.spin.set(0, 0, 0)
          ball.lastTouch = p
          ball.lastTouchSide = p.side
          p.touchCd = 0.05
          continue
        }

        const push = sp > 0.5 ? sp * 1.15 + 1.6 : 0
        ball.vel.x = p.facing.x * push
        ball.vel.z = p.facing.z * push
        ball.vel.y = 0.15
        ball.spin.set(0, 0, 0)
        ball.pos.x = p.pos.x + p.facing.x * 0.55
        ball.pos.z = p.pos.z + p.facing.z * 0.55
        ball.pos.y = BALL.radius
        ball.lastTouch = p
        ball.lastTouchSide = p.side
        p.touchCd = 0.32
      }
    }
  }

  function handlePosts() {
    for (const sign of [-1, 1]) {
      const gx = sign * FIELD.halfL
      for (const zs of [-1, 1]) {
        const pz = zs * FIELD.goalW / 2
        const dx = ball.pos.x - gx
        const dz = ball.pos.z - pz
        const d = Math.hypot(dx, dz)
        if (d < BALL.radius + 0.09 && ball.pos.y < FIELD.goalH + 0.1) {
          const nx = dx / (d || 1)
          const nz = dz / (d || 1)
          const vn = ball.vel.x * nx + ball.vel.z * nz
          if (vn < 0) {
            ball.vel.x -= 1.7 * vn * nx
            ball.vel.z -= 1.7 * vn * nz
          }
          ball.pos.x = gx + nx * (BALL.radius + 0.1)
          ball.pos.z = pz + nz * (BALL.radius + 0.1)
          audio.tackle()
        }
      }
      if (
        Math.abs(ball.pos.x - gx) < 0.16 &&
        Math.abs(ball.pos.z) < FIELD.goalW / 2 &&
        Math.abs(ball.pos.y - FIELD.goalH) < 0.13
      ) {
        ball.vel.y = -Math.abs(ball.vel.y) * 0.6
      }
    }
  }

  function checkGoal() {
    if (state.phase !== 'playing') return
    const x = ball.pos.x
    if (Math.abs(x) > FIELD.halfL + 0.06) {
      if (Math.abs(ball.pos.z) < FIELD.goalW / 2 - 0.02 && ball.pos.y < FIELD.goalH - 0.02) {
        scoreGoal(x > 0 ? 'home' : 'away')
      }
    }
  }

  function checkBounds() {
    if (state.phase !== 'playing') return
    if (Math.abs(ball.pos.z) > FIELD.halfW + 0.4 || Math.abs(ball.pos.x) > FIELD.halfL + 0.4) {
      if (state.training) {
        state.trainingResetTimer = 1.1
        state.phase = 'goal'
        state.goalTimer = 0.6
        state.timeScale = 1
        emit('Para fora — nova bola', 'info')
        return
      }
      const restartSide = ball.lastTouchSide === 'home' ? away : home
      const x = clamp(ball.pos.x, -FIELD.halfL + 1, FIELD.halfL - 1)
      const z = clamp(ball.pos.z, -FIELD.halfW + 1, FIELD.halfW - 1)
      ball.pos.set(x, BALL.radius, z)
      ball.vel.set(0, 0, 0)
      ball.spin.set(0, 0, 0)
      state.phase = 'restart'
      state.phaseTimer = 1.1
      state.restartPoint = { x, z }
      state.charging = false
      state.charge = 0
      trajLine.visible = false

      let taker = null
      let bestD = Infinity
      for (const p of restartSide.players) {
        if (p.isGK || p.disabled) continue
        const d = Math.hypot(p.pos.x - x, p.pos.z - z)
        if (d < bestD) {
          bestD = d
          taker = p
        }
      }
      if (taker) {
        taker.pos.x = x - restartSide.dir * 0.9
        taker.pos.z = z
        taker.holdTarget = { x: taker.pos.x, z: taker.pos.z }
        taker.facing.x = restartSide.dir
        taker.facing.z = 0
      }
      state.restartTaker = taker
      emit('Bola fora — reposição', 'info')
    }
  }

  function updateBall(dt) {
    const active = state.phase === 'playing' || state.phase === 'goal'
    if (active) {
      stepBall(ball, dt)
      if (Math.abs(ball.pos.x) > FIELD.halfL) {
        ball.vel.multiplyScalar(Math.exp(-3.2 * dt))
      }
      handlePosts()
      updateBallTouch()
      checkGoal()
      checkBounds()
    }
    updateBallVisual(ball)
  }

  // ---------- phases ----------
  function endMatch() {
    if (state.finished) return
    state.finished = true
    state.phase = 'ended'
    state.timeScale = 1
    state.charging = false
    trajLine.visible = false
    audio.whistle()
    const possTotal = state.possession.home + state.possession.away || 1
    const result = {
      mode: config.mode,
      home: {
        id: home.team.id,
        name: home.team.name,
        short: home.team.short,
        score: home.score,
        stats: home.stats,
        colors: home.colors,
      },
      away: {
        id: away.team.id,
        name: away.team.name,
        short: away.team.short,
        score: away.score,
        stats: away.stats,
        colors: away.colors,
      },
      goals: state.goals,
      possession: [
        Math.round((state.possession.home / possTotal) * 100),
        Math.round((state.possession.away / possTotal) * 100),
      ],
      trainingScore: state.trainingScore,
      minute: currentMinute(),
      difficulty: diff.id,
      meta: config.meta || null,
      duration: state.training ? state.training.duration || TRAINING_SECONDS : state.halfSeconds * 2,
    }
    onEnd(result)
  }

  function updatePhases(dt) {
    if (state.training) {
      if (state.phase === 'playing') {
        state.trainingTime -= dt
        if (state.trainingTime <= 0) {
          state.trainingTime = 0
          endMatch()
        }
      } else if (state.phase === 'goal') {
        state.goalTimer -= dt
        if (state.goalTimer < 1.4) state.timeScale = 1
        if (state.goalTimer <= 0) resetTrainingBall()
      }
      return
    }

    if (state.phase === 'kickoff') {
      state.phaseTimer -= dt
      if (state.phaseTimer <= 0) {
        state.phase = 'playing'
        audio.whistle()
        emit('Bola rolando!', 'info')
      }
    } else if (state.phase === 'playing') {
      state.elapsed += dt
      if (state.elapsed >= state.halfSeconds) {
        if (state.half === 1) {
          state.phase = 'halftime'
          state.phaseTimer = 3
          audio.whistle()
          emit('Fim do primeiro tempo', 'info')
        } else {
          endMatch()
        }
      }
    } else if (state.phase === 'halftime') {
      state.phaseTimer -= dt
      if (state.phaseTimer <= 0) {
        state.half = 2
        state.elapsed = 0
        kickoff(away, 1.4)
        emit('Começa o segundo tempo!', 'info')
      }
    } else if (state.phase === 'goal') {
      state.goalTimer -= dt
      if (state.goalTimer < 3.4) state.timeScale = 1
      if (state.goalTimer <= 0) {
        const conceding = state.goalSide === 'home' ? away : home
        kickoff(conceding, 1.4)
      }
    } else if (state.phase === 'restart') {
      state.phaseTimer -= dt
      if (state.phaseTimer <= 0) {
        state.phase = 'playing'
        const taker = state.restartTaker
        if (taker) {
          taker.kickCd = 0
          ball.pos.set(taker.pos.x + taker.facing.x * 0.6, BALL.radius, taker.pos.z + taker.facing.z * 0.6)
          ball.lastTouch = taker
          ball.lastTouchSide = taker.side
          pass(taker, { through: false })
        }
      }
    }
  }

  // ---------- camera ----------
  const camLook = new THREE.Vector3()

  function updateCamera(dt, now) {
    if (state.phase === 'goal') {
      const gx = state.goalSide === 'home' ? FIELD.halfL : -FIELD.halfL
      const sgn = Math.sign(gx)
      const ang = state.goalTimer * 0.8
      const desired = new THREE.Vector3(gx - sgn * 8 + Math.cos(ang) * 6, 6, Math.sin(ang) * 10)
      camera.position.lerp(desired, 1 - Math.exp(-2.2 * dt))
      camLook.lerp(new THREE.Vector3(gx, 1.1, 0), 1 - Math.exp(-4 * dt))
      camera.lookAt(camLook)
    } else {
      const focus = ball.pos
      const back = state.training ? 11.5 : 15.5
      const height = state.training ? 9.5 : 12.5
      const desired = new THREE.Vector3(focus.x - back, height, focus.z * 0.42)
      camera.position.lerp(desired, 1 - Math.exp(-4.5 * dt))
      camLook.lerp(new THREE.Vector3(focus.x + 9, 0.6, focus.z * 0.5), 1 - Math.exp(-5 * dt))
      camera.lookAt(camLook)
    }

    if (state.trauma > 0.001) {
      state.trauma = Math.max(0, state.trauma - dt * 1.6)
      const s = state.trauma * state.trauma
      camera.position.x += Math.sin(now * 0.045) * 0.6 * s
      camera.position.y += Math.sin(now * 0.061) * 0.4 * s
      camera.position.z += Math.cos(now * 0.053) * 0.5 * s
      camera.lookAt(camLook)
    }
  }

  // ---------- trajectory ----------
  function updateTrajectory() {
    if (!state.charging || !state.selected || state.phase !== 'playing') {
      trajLine.visible = false
      return
    }
    const p = state.selected
    const type = SHOTS[state.shotType]
    const plan = planShot(p, type, state.charge, state.aim, 0)
    const pts = predictTrajectory(ball.pos, plan.vel, plan.spin, 100)
    const arr = trajGeo.attributes.position.array
    const n = Math.min(pts.length, 150)
    for (let i = 0; i < n; i++) {
      arr[i * 3] = pts[i].x
      arr[i * 3 + 1] = pts[i].y
      arr[i * 3 + 2] = pts[i].z
    }
    trajGeo.setDrawRange(0, n)
    trajGeo.attributes.position.needsUpdate = true
    trajLine.visible = true
    trajLine.material.color.set(type.color)
  }

  // ---------- HUD ----------
  let lastHudPayload = null

  function pushHud() {
    const possTotal = state.possession.home + state.possession.away || 1
    const payload = {
      score: [home.score, away.score],
      minute: currentMinute(),
      half: state.half,
      phase: state.phase,
      charging: state.charging,
      charge: state.charge,
      shotType: state.shotType,
      stamina: state.selected ? state.selected.stamina : 100,
      selectedName: state.selected ? state.selected.name : '',
      selectedNumber: state.selected ? state.selected.number : 9,
      teamName: home.team.name,
      teamShort: home.team.short,
      awayName: away.team.name,
      awayShort: away.team.short,
      aim: state.aim,
      possession: [
        Math.round((state.possession.home / possTotal) * 100),
        Math.round((state.possession.away / possTotal) * 100),
      ],
      stats: { ...home.stats, goalsByType: { ...home.stats.goalsByType } },
      awayStats: { ...away.stats },
      training: state.training
        ? { score: state.trainingScore, timeLeft: Math.ceil(state.trainingTime), target: state.targetIndex }
        : null,
      feed: state.feed.slice(-4),
      goals: state.goals.slice(-4),
      timeScale: state.timeScale,
    }
    lastHudPayload = payload
    onHud(payload)
  }

  // ---------- loop ----------
  let raf = 0
  let last = performance.now()

  function frame(now) {
    const raw = Math.min((now - last) / 1000, 0.05)
    last = now
    if (!state.paused) {
      const dt = raw * state.timeScale
      state.time += dt

      if (state.phase === 'playing') {
        handleInput(raw)
        const possessor = getPossessor()
        if (possessor) state.possession[possessor.side] += dt
        else if (ball.lastTouchSide) state.possession[ball.lastTouchSide] += dt * 0.4
        updateAI(dt, {
          home,
          away,
          ball,
          state,
          diff,
          formationPos,
          possessor,
          shoot,
          pass,
          finta,
          selected: state.selected,
          training: !!state.training,
        })
      } else {
        input.endFrame()
      }

      updatePlayers(dt)
      updateBall(dt)
      updatePhases(dt)
      updateCamera(raw, now)
      updateTrajectory()
      updateConfetti(dt)

      const sel = state.selected
      if (sel) {
        ring.visible = true
        ring.position.set(sel.pos.x, 0.045, sel.pos.z)
        ring.material.opacity = 0.5 + Math.sin(state.time * 6) * 0.22
      } else {
        ring.visible = false
      }

      if (now - state.lastHud > 100) {
        state.lastHud = now
        pushHud()
      }
    }

    renderer.render(scene, camera)
    raf = requestAnimationFrame(frame)
  }

  function onResize() {
    const w = canvas.clientWidth || window.innerWidth
    const h = canvas.clientHeight || window.innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }

  window.addEventListener('resize', onResize)

  function start() {
    onResize()
    if (state.training) {
      setupTraining()
      state.phase = 'playing'
      state.phaseTimer = 0
      emit('Treino livre — mire nos alvos!', 'info')
    } else {
      kickoff(home, 2.0)
      if (config.startScore && (config.startScore.home || config.startScore.away)) {
        emit(`Placar inicial: ${config.startScore.home} x ${config.startScore.away}`, 'info')
      }
    }
    snapCamera()
    pushHud()
    last = performance.now()
    raf = requestAnimationFrame(frame)
  }

  function dispose() {
    cancelAnimationFrame(raf)
    narrator.stop()
    window.removeEventListener('resize', onResize)
    input.dispose()
    scene.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose?.()
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
        for (const m of mats) {
          if (m.map) m.map.dispose?.()
          m.dispose?.()
        }
      }
    })
    renderer.dispose()
  }

  const api = {
    start,
    dispose,
    setPaused: (v) => {
      state.paused = v
      if (v) {
        state.charging = false
        state.charge = 0
        trajLine.visible = false
      }
    },
    isPaused: () => state.paused,
    getState: () => state,
  }

  if (import.meta.env.DEV) {
    window.__fc = {
      state,
      home,
      away,
      ball,
      shoot: (opts = {}) => shoot(state.selected, opts),
      pass: (opts = {}) => pass(state.selected, opts),
      finta: (kind) => finta(state.selected, kind),
      setBall: (x, z, y = BALL.radius) => {
        ball.pos.set(x, y, z)
        ball.vel.set(0, 0, 0)
        ball.spin.set(0, 0, 0)
      },
      setPlayer: (x, z) => {
        state.selected.pos.x = x
        state.selected.pos.z = z
        state.selected.vel.x = 0
        state.selected.vel.z = 0
      },
      hud: () => lastHudPayload,
    }
  }

  return api
}
