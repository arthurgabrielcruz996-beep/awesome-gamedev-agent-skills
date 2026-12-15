import * as THREE from 'three'
import { BALL, FIELD } from './constants'

const TRAIL_LEN = 22

function makeBallTexture() {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = '#f7f9fb'
  ctx.fillRect(0, 0, 512, 256)

  const pentagon = (cx, cy, r, rot = 0) => {
    ctx.beginPath()
    for (let i = 0; i < 5; i++) {
      const a = rot + (i * Math.PI * 2) / 5
      const x = cx + Math.cos(a) * r
      const y = cy + Math.sin(a) * r
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fill()
  }

  ctx.fillStyle = '#171b22'
  const spots = [
    [60, 60, 26], [170, 110, 30], [290, 60, 26], [410, 110, 30],
    [110, 210, 28], [240, 200, 30], [360, 220, 28], [480, 60, 24],
    [20, 150, 22], [470, 190, 24], [220, 20, 22], [330, 150, 24],
  ]
  for (const [x, y, r] of spots) pentagon(x, y, r, Math.random() * 2)

  ctx.strokeStyle = 'rgba(20,24,32,0.35)'
  ctx.lineWidth = 2
  for (let i = 0; i < 10; i++) {
    ctx.beginPath()
    ctx.moveTo(Math.random() * 512, Math.random() * 256)
    ctx.quadraticCurveTo(Math.random() * 512, Math.random() * 256, Math.random() * 512, Math.random() * 256)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function createBall(scene) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(BALL.radius, 18, 14),
    new THREE.MeshStandardMaterial({ map: makeBallTexture(), roughness: 0.42, metalness: 0.02 })
  )
  mesh.castShadow = true
  scene.add(mesh)

  const positions = new Float32Array(TRAIL_LEN * 3)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const trail = new THREE.Line(
    geo,
    new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.32 })
  )
  scene.add(trail)

  return {
    mesh,
    trail,
    trailPositions: positions,
    trailPoints: Array.from({ length: TRAIL_LEN }, () => new THREE.Vector3()),
  }
}

export function updateBallVisual(ball) {
  ball.mesh.position.copy(ball.pos)
  const pts = ball.trailPoints
  for (let i = pts.length - 1; i > 0; i--) pts[i].copy(pts[i - 1])
  pts[0].copy(ball.pos)
  for (let i = 0; i < pts.length; i++) {
    ball.trailPositions[i * 3] = pts[i].x
    ball.trailPositions[i * 3 + 1] = pts[i].y
    ball.trailPositions[i * 3 + 2] = pts[i].z
  }
  ball.trail.geometry.attributes.position.needsUpdate = true
  const speed = ball.vel.length()
  ball.trail.material.opacity = Math.min(0.4, speed / 90)
}

export function stepBall(ball, dt) {
  const p = ball.pos
  const v = ball.vel
  const s = ball.spin
  const airborne = p.y > BALL.radius + 0.004

  if (airborne) {
    v.y -= BALL.gravity * dt
    const mag = new THREE.Vector3().crossVectors(s, v).multiplyScalar(BALL.magnus)
    v.addScaledVector(mag, dt)
    v.multiplyScalar(1 - BALL.airDrag * dt)
    s.multiplyScalar(1 - 0.22 * dt)
  } else {
    const f = Math.exp(-BALL.groundDrag * dt)
    v.x *= f
    v.z *= f
    s.multiplyScalar(Math.exp(-1.7 * dt))
  }

  p.addScaledVector(v, dt)

  if (p.y < BALL.radius) {
    p.y = BALL.radius
    if (v.y < -0.6) {
      v.y = -v.y * BALL.bounce
      v.x *= 0.94
      v.z *= 0.94
      s.multiplyScalar(0.8)
    } else {
      v.y = 0
    }
  }

  const speed = v.length()
  if (speed > 45) v.setLength(45)
}

/** Resolve o arco balístico que passa exatamente pelo alvo com a velocidade dada. */
export function solveArc(from, to, speed, high = false) {
  const dx = to.x - from.x
  const dz = to.z - from.z
  const d = Math.max(0.001, Math.hypot(dx, dz))
  const dy = to.y - from.y
  const g = BALL.gravity
  const s2 = speed * speed
  const disc = s2 * s2 - g * (g * d * d + 2 * dy * s2)
  if (disc < 0) {
    const ang = Math.PI / 4
    const horiz = speed * Math.cos(ang)
    return new THREE.Vector3((dx / d) * horiz, speed * Math.sin(ang), (dz / d) * horiz)
  }
  const root = Math.sqrt(disc)
  const tan = high ? (s2 + root) / (g * d) : (s2 - root) / (g * d)
  const ang = Math.atan(tan)
  const horiz = speed * Math.cos(ang)
  return new THREE.Vector3((dx / d) * horiz, speed * Math.sin(ang), (dz / d) * horiz)
}

export function shotVelocity(from, target, speed, highArc, spreadDeg) {
  const base = solveArc(from, target, speed, highArc)
  const err = ((Math.random() * 2 - 1) * spreadDeg * Math.PI) / 180
  const cos = Math.cos(err)
  const sin = Math.sin(err)
  return new THREE.Vector3(
    base.x * cos - base.z * sin,
    base.y,
    base.x * sin + base.z * cos
  )
}

/** Simula até a bola cruzar o plano do gol e devolve a posição atingida. */
export function simulateAtGoalX(pos, vel, spin, goalX) {
  const temp = { pos: pos.clone(), vel: vel.clone(), spin: spin.clone() }
  const dir = goalX > pos.x ? 1 : -1
  for (let i = 0; i < 320; i++) {
    stepBall(temp, 1 / 120)
    if ((dir > 0 && temp.pos.x >= goalX) || (dir < 0 && temp.pos.x <= goalX)) break
    if (temp.pos.y <= BALL.radius + 0.001 && temp.vel.length() < 0.4) break
  }
  return temp.pos.clone()
}

export function predictTrajectory(pos, vel, spin, steps = 110) {
  const temp = {
    pos: pos.clone(),
    vel: vel.clone(),
    spin: spin.clone(),
  }
  const pts = [temp.pos.clone()]
  for (let i = 0; i < steps; i++) {
    stepBall(temp, 1 / 60)
    if (i % 2 === 0) pts.push(temp.pos.clone())
    if (Math.abs(temp.pos.x) > FIELD.halfL - 0.2) break
    if (Math.abs(temp.pos.z) > FIELD.halfW + 2) break
    if (temp.pos.y < BALL.radius && temp.vel.length() < 0.4) break
  }
  return pts
}
