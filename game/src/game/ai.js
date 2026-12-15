import { FIELD } from './constants'
import { clamp, dist, lerp } from '../lib/utils'

function nearestOpponent(p, opp) {
  let best = null
  let bestD = Infinity
  for (const o of opp.players) {
    if (o.isGK) continue
    const d = dist(p.pos.x, p.pos.z, o.pos.x, o.pos.z)
    if (d < bestD) {
      bestD = d
      best = o
    }
  }
  return { p: best, d: bestD }
}

function predictBall(ball) {
  return {
    x: clamp(ball.pos.x + ball.vel.x * 0.32, -FIELD.halfL, FIELD.halfL),
    z: clamp(ball.pos.z + ball.vel.z * 0.32, -FIELD.halfW, FIELD.halfW),
  }
}

function dribbleTarget(p, side, opp) {
  const goalX = p.dir * FIELD.halfL
  let dx = goalX - p.pos.x
  let dz = -p.pos.z
  const len = Math.hypot(dx, dz) || 1
  dx /= len
  dz /= len

  for (const o of opp.players) {
    if (o.isGK) continue
    const ox = p.pos.x - o.pos.x
    const oz = p.pos.z - o.pos.z
    const d = Math.hypot(ox, oz)
    if (d > 0.001 && d < 8) {
      const w = ((8 - d) / 8) * 1.7
      dx += (ox / d) * w
      dz += (oz / d) * w
    }
  }
  // puxa para o meio quando colado à lateral
  dz += clamp(-p.pos.z * 0.02, -0.4, 0.4)
  const l2 = Math.hypot(dx, dz) || 1
  return {
    x: clamp(p.pos.x + (dx / l2) * 7, -FIELD.halfL + 1, FIELD.halfL - 1),
    z: clamp(p.pos.z + (dz / l2) * 7, -FIELD.halfW + 2, FIELD.halfW - 2),
  }
}

function attackTarget(p, side, ball, state, formationPos) {
  const base = formationPos(p)
  const push = p.index === 9 ? 9 : p.index === 8 || p.index === 10 ? 6 : p.index >= 5 && p.index <= 7 ? 4 : 1.5
  const behindBall = (ball.pos.x - p.pos.x) * side.dir > 12
  return {
    x: clamp(base.x + side.dir * (behindBall ? 2 : push), -FIELD.halfL + 2, FIELD.halfL - 2),
    z: clamp(base.z + Math.sin(state.time * 0.55 + p.index * 1.7) * 2.2, -FIELD.halfW + 3, FIELD.halfW - 3),
  }
}

function defendTarget(p, side, opp, ball, formationPos) {
  const base = formationPos(p)
  const goalX = -side.dir * FIELD.halfL
  let target = { x: base.x, z: base.z }

  if (p.index <= 5) {
    let mark = null
    let bestD = 11
    for (const o of opp.players) {
      if (o.isGK) continue
      const d = dist(o.pos.x, o.pos.z, base.x, base.z)
      if (d < bestD) {
        bestD = d
        mark = o
      }
    }
    if (mark) {
      target = {
        x: lerp(mark.pos.x, goalX, 0.24),
        z: lerp(mark.pos.z, 0, 0.12),
      }
    }
  }
  // desloca a linha para o lado da bola
  target.z = clamp(target.z + ball.pos.z * 0.12, -FIELD.halfW + 3, FIELD.halfW - 3)
  return target
}

function updateGK(gk, side, ball, ctx, dt) {
  const goalX = -side.dir * FIELD.halfL
  const ballDist = Math.hypot(ball.pos.x - gk.pos.x, ball.pos.z - gk.pos.z)
  let targetX = goalX + side.dir * 1.1
  let targetZ = clamp(ball.pos.z * 0.32, -3.2, 3.2)
  let sprint = false

  const towardGoal = ball.vel.x * side.dir < -5
  const incoming = towardGoal && Math.hypot(ball.vel.x, ball.vel.z) > 14
  if (incoming) {
    if (!gk.shotSeen) {
      gk.shotSeen = true
      gk.reactCd = Math.max(0.15, 0.58 - ctx.diff.gk * 0.16)
      gk.predZ = null
    }
  } else {
    gk.shotSeen = false
    gk.reactCd = 0
    gk.predZ = null
  }
  if (gk.reactCd > 0) gk.reactCd -= dt

  if (towardGoal && gk.reactCd <= 0 && Math.abs(ball.pos.x - goalX) < 48) {
    const t = (goalX - ball.pos.x) / (ball.vel.x || 0.0001)
    if (t > 0 && t < 1.7) {
      // o goleiro "aposta" num canto: o erro cai com a dificuldade
      if (gk.predZ == null) {
        const err = (Math.random() * 2 - 1) * Math.max(0.25, 1.5 - ctx.diff.gk)
        gk.predZ = clamp(ball.pos.z + ball.vel.z * t + err, -3.7, 3.7)
      }
      targetZ = gk.predZ
      targetX = goalX + side.dir * 0.55
      sprint = true
      const lateral = targetZ - gk.pos.z
      gk.diveSide = Math.sign(lateral || 1)
      if (Math.abs(lateral) > 0.65 && t < 0.6) {
        gk.diveAmt = Math.min(1, Math.abs(lateral) / 2.1)
      }
    }
  }

  const outfield = side.players.slice(1)
  let defDist = Infinity
  for (const p of outfield) defDist = Math.min(defDist, Math.hypot(p.pos.x - ball.pos.x, p.pos.z - ball.pos.z))
  const inBox = Math.abs(ball.pos.x - goalX) < 17 && Math.abs(ball.pos.z) < 21
  if (inBox && ballDist < 8 && defDist > 3.0) {
    targetX = clamp(ball.pos.x, Math.min(goalX, goalX + side.dir * 16), Math.max(goalX, goalX + side.dir * 16))
    targetZ = clamp(ball.pos.z, -18, 18)
    sprint = true
  }

  gk.aiTarget = { x: targetX, z: targetZ }
  gk.aiSprint = sprint
}

export function updateAI(dt, ctx) {
  const { home, away, ball, state, diff, formationPos, possessor, shoot, pass, finta, selected } = ctx

  for (const side of [home, away]) {
    const opp = side.side === 'home' ? away : home
    const hasBall = possessor && possessor.side === side.side

    if (ctx.training && side.side === 'home') {
      for (const p of side.players) {
        if (p.isGK || p === selected) continue
        p.aiTarget = p.holdTarget || formationPos(p)
        p.aiSprint = false
      }
      continue
    }

    updateGK(side.players[0], side, ball, ctx, dt)

    const chasers = side.players
      .slice(1)
      .map((p) => ({ p, d: Math.hypot(p.pos.x - ball.pos.x, p.pos.z - ball.pos.z) }))
      .sort((a, b) => a.d - b.d)

    for (const p of side.players) {
      if (p.isGK || p.disabled) continue
      if (p === selected) continue
      const dBall = Math.hypot(p.pos.x - ball.pos.x, p.pos.z - ball.pos.z)
      let target
      let sprint = false

      if (p === possessor) {
        p.decideCd -= dt
        if (p.decideCd <= 0) {
          p.decideCd = diff.decide
          const goalX = p.dir * FIELD.halfL
          const dGoal = Math.hypot(goalX - p.pos.x, -p.pos.z)
          const nearest = nearestOpponent(p, opp)
          if (dGoal < 23 && nearest.d > 1.7 && Math.random() < 0.62) {
            shoot(p, { auto: true })
          } else if (nearest.d < 5.2 && Math.random() < 0.62) {
            pass(p, { through: dGoal < 34 })
          } else if (nearest.d < 3 && Math.random() < 0.14) {
            finta(p, ['elastico', 'corte', 'chapeu'][(Math.random() * 3) | 0])
          }
        }
        target = dribbleTarget(p, side, opp)
        sprint = true
      } else if (hasBall) {
        target = attackTarget(p, side, ball, state, formationPos)
        sprint = dBall > 10
      } else {
        const rank = chasers.findIndex((c) => c.p === p)
        if (rank < 2 && (dBall < 26 || side.dir * ball.pos.x < 0)) {
          target = predictBall(ball)
          sprint = true
        } else {
          target = defendTarget(p, side, opp, ball, formationPos)
          sprint = rank < 4 && dBall < 30
        }
      }

      p.aiTarget = target
      p.aiSprint = sprint
    }
  }
}
