import * as THREE from 'three'
import { buildStadium } from './pitch'
import { createPlayerObject, animatePlayer } from './player'
import { createBall, updateBallVisual } from './ball'
import { FORMATION, BALL, FIELD } from './constants'
import { TEAMS } from '../data/teams'

/** Cena de fundo do menu: estádio noturno com os times perfilados. */
export function createAttract(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1
  renderer.outputColorSpace = THREE.SRGBColorSpace

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 400)
  buildStadium(scene)

  const ballObj = createBall(scene)
  const ball = { pos: new THREE.Vector3(0, BALL.radius, 0), vel: new THREE.Vector3(), spin: new THREE.Vector3(), ...ballObj }
  updateBallVisual(ball)

  const home = TEAMS.find((t) => t.id === 'rio-rubro')
  const away = TEAMS.find((t) => t.id === 'real-castilla')
  const players = []

  for (const [team, dir, tag] of [[home, 1, 'h'], [away, -1, 'a']]) {
    const colors = { ...team.colors, shorts: team.colors.secondary, socks: team.colors.primary }
    team.squad.forEach((info, i) => {
      const obj = createPlayerObject({ colors, isGK: i === 0, index: i + (tag === 'a' ? 5 : 0) })
      const f = FORMATION[i]
      const x = dir > 0 ? -FIELD.halfL + f[0] * FIELD.length : FIELD.halfL - f[0] * FIELD.length
      const z = f[1] * (FIELD.halfW - 6)
      const p = {
        ...obj,
        pos: { x, z },
        vel: { x: 0, z: 0 },
        facing: { x: dir, z: 0 },
        phase: Math.random() * 6,
        diveAmt: 0,
        diveSide: 1,
        isGK: i === 0,
      }
      obj.group.position.set(x, 0, z)
      obj.group.rotation.y = Math.atan2(dir, 0)
      scene.add(obj.group)
      players.push(p)
    })
  }

  let raf = 0
  let angle = 0.9
  let last = performance.now()

  function resize() {
    const w = canvas.clientWidth || window.innerWidth
    const h = canvas.clientHeight || window.innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    angle += dt * 0.07
    const radius = 60
    camera.position.set(Math.cos(angle) * radius, 27 + Math.sin(angle * 0.7) * 2, Math.sin(angle) * radius)
    camera.lookAt(0, 1.5, 0)

    for (let i = 0; i < players.length; i++) {
      const p = players[i]
      p.phase += dt * 1.6
      p.group.position.y = Math.sin(now * 0.0012 + i) * 0.012
      animatePlayer(p, dt)
    }
    ball.mesh.rotation.y += dt * 0.6
    renderer.render(scene, camera)
    raf = requestAnimationFrame(frame)
  }

  resize()
  window.addEventListener('resize', resize)
  raf = requestAnimationFrame(frame)

  return {
    dispose: () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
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
    },
  }
}
