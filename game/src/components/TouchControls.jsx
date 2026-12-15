import { useCallback, useEffect, useRef, useState } from 'react'
import { SHOT_ORDER, SHOTS } from '../game/constants'

// On-screen controls for phones/tablets. They drive the same key codes the
// keyboard uses, through the match engine's press/release/tap API.
const DIRS = ['KeyW', 'KeyS', 'KeyA', 'KeyD']
const DEAD = 0.22

function axesFor(nx, ny) {
  const out = new Set()
  if (ny < -DEAD) out.add('KeyW')
  if (ny > DEAD) out.add('KeyS')
  if (nx < -DEAD) out.add('KeyA')
  if (nx > DEAD) out.add('KeyD')
  return out
}

function HoldButton({ engine, code, className = '', children }) {
  const [on, setOn] = useState(false)
  const pointerId = useRef(null)

  const start = (e) => {
    e.preventDefault()
    pointerId.current = e.pointerId
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch {
      /* pointer already released */
    }
    engine.current?.press(code)
    setOn(true)
  }
  const stop = (e) => {
    if (pointerId.current === null) return
    if (e && e.pointerId !== pointerId.current) return
    pointerId.current = null
    engine.current?.release(code)
    setOn(false)
  }

  return (
    <button
      type="button"
      className={`touch-btn ${className}${on ? ' on' : ''}`}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}

function TapButton({ engine, code, className = '', onTap, children }) {
  const [on, setOn] = useState(false)

  const fire = (e) => {
    e.preventDefault()
    engine.current?.tap(code)
    onTap?.()
    setOn(true)
  }

  return (
    <button
      type="button"
      className={`touch-btn ${className}${on ? ' on' : ''}`}
      onPointerDown={fire}
      onPointerUp={() => setOn(false)}
      onPointerCancel={() => setOn(false)}
      onPointerLeave={() => setOn(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}

export default function TouchControls({ engine, onPause }) {
  const stickRef = useRef(null)
  const stickPointer = useRef(null)
  const heldDirs = useRef(new Set())
  const [knob, setKnob] = useState({ x: 0, y: 0 })
  const [sprint, setSprint] = useState(false)
  const [shot, setShot] = useState(SHOT_ORDER[0])

  const applyDirs = useCallback(
    (next) => {
      const api = engine.current
      if (!api) return
      for (const code of DIRS) {
        if (next.has(code) && !heldDirs.current.has(code)) api.press(code)
        else if (!next.has(code) && heldDirs.current.has(code)) api.release(code)
      }
      heldDirs.current = next
    },
    [engine]
  )

  const moveStick = (e) => {
    const el = stickRef.current
    if (!el || e.pointerId !== stickPointer.current) return
    const rect = el.getBoundingClientRect()
    const radius = rect.width / 2
    const max = radius * 0.68
    let dx = e.clientX - (rect.left + radius)
    let dy = e.clientY - (rect.top + radius)
    const d = Math.hypot(dx, dy)
    if (d > max) {
      dx = (dx / d) * max
      dy = (dy / d) * max
    }
    setKnob({ x: dx, y: dy })
    applyDirs(axesFor(dx / max, dy / max))
  }

  const startStick = (e) => {
    e.preventDefault()
    stickPointer.current = e.pointerId
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch {
      /* pointer already released */
    }
    moveStick(e)
  }

  const endStick = (e) => {
    if (e && stickPointer.current !== null && e.pointerId !== stickPointer.current) return
    stickPointer.current = null
    setKnob({ x: 0, y: 0 })
    applyDirs(new Set())
  }

  const toggleSprint = () => {
    setSprint((prev) => {
      const next = !prev
      if (next) engine.current?.press('ShiftLeft')
      else engine.current?.release('ShiftLeft')
      return next
    })
  }

  const pickShot = (id) => {
    engine.current?.tap(`Digit${SHOTS[id].key}`)
    setShot(id)
  }

  useEffect(() => {
    const api = engine.current
    return () => {
      api?.releaseAll?.()
    }
  }, [engine])

  return (
    <div className="touch-controls">
      <button type="button" className="touch-btn touch-pause" onPointerDown={(e) => { e.preventDefault(); onPause() }} aria-label="Pausar">
        <span className="pause-bars" />
      </button>

      <div
        ref={stickRef}
        className="touch-stick"
        onPointerDown={startStick}
        onPointerMove={moveStick}
        onPointerUp={endStick}
        onPointerCancel={endStick}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span className="touch-stick-ring" />
        <span className="touch-stick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
      </div>

      <div className="touch-actions">
        <div className="touch-shots">
          {SHOT_ORDER.map((id) => (
            <button
              type="button"
              key={id}
              className={`touch-chip${shot === id ? ' on' : ''}`}
              style={{ '--shot': SHOTS[id].color }}
              onPointerDown={(e) => {
                e.preventDefault()
                pickShot(id)
              }}
            >
              {SHOTS[id].name}
            </button>
          ))}
        </div>

        <div className="touch-pads">
          <button type="button" className={`touch-btn${sprint ? ' on' : ''}`} onPointerDown={(e) => { e.preventDefault(); toggleSprint() }}>
            Correr
          </button>
          <TapButton engine={engine} code="KeyQ" className="touch-small">
            Trocar
          </TapButton>
          <TapButton engine={engine} code="KeyX" className="touch-small">
            Passe
          </TapButton>
          <TapButton engine={engine} code="KeyZ" className="touch-small">
            Finta
          </TapButton>
          <TapButton engine={engine} code="KeyC" className="touch-small">
            Cruzar
          </TapButton>
          <HoldButton engine={engine} code="Space" className="touch-shoot">
            Chutar
          </HoldButton>
        </div>
      </div>
    </div>
  )
}
