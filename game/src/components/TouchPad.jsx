import { useEffect, useState } from 'react'
import {
  pressVirtual,
  releaseVirtual,
  tapVirtual,
  clearVirtual,
} from '../game/input'

const DIRS = [
  { code: 'KeyW', label: '▲', pos: 'up' },
  { code: 'KeyA', label: '◀', pos: 'left' },
  { code: 'KeyD', label: '▶', pos: 'right' },
  { code: 'KeyS', label: '▼', pos: 'down' },
]

// As três fintas (Z/V/B) dividem um único botão: cada toque alterna a próxima.
const FINTA = [
  { code: 'KeyZ', label: 'ELÁSTICO' },
  { code: 'KeyV', label: 'CHAPÉU' },
  { code: 'KeyB', label: 'CORTE' },
]

function HoldButton({ code, className = '', children }) {
  const start = (e) => {
    e.preventDefault()
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch {
      // ponteiro sintético (sem id válido) — seguir sem captura
    }
    pressVirtual(code)
  }
  const end = () => releaseVirtual(code)

  return (
    <button
      type="button"
      className={`tp-btn ${className}`}
      onPointerDown={start}
      onPointerUp={end}
      onPointerCancel={end}
      onPointerLeave={end}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}

function TapButton({ code, className = '', children, onTap }) {
  const fire = (e) => {
    e.preventDefault()
    tapVirtual(code)
    onTap?.()
  }

  return (
    <button
      type="button"
      className={`tp-btn ${className}`}
      onPointerDown={fire}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}

export default function TouchPad({ onPause }) {
  const [finta, setFinta] = useState(0)

  useEffect(() => clearVirtual, [])

  return (
    <div className="touch-pad">
      <button
        type="button"
        className="tp-pause"
        onClick={onPause}
        onContextMenu={(e) => e.preventDefault()}
        aria-label="Pausar"
      >
        ❚❚
      </button>

      <div className="tp-dpad">
        {DIRS.map((d) => (
          <HoldButton key={d.code} code={d.code} className={`tp-dir tp-${d.pos}`}>
            {d.label}
          </HoldButton>
        ))}
      </div>

      <div className="tp-actions">
        <TapButton code="KeyX" className="tp-act">PASSE</TapButton>
        <TapButton code="KeyC" className="tp-act">CRUZAR</TapButton>
        <TapButton
          code={FINTA[finta].code}
          className="tp-act tp-finta"
          onTap={() => setFinta((f) => (f + 1) % FINTA.length)}
        >
          {FINTA[finta].label}
        </TapButton>
        <TapButton code="KeyQ" className="tp-act">TROCAR</TapButton>
        <HoldButton code="ShiftLeft" className="tp-act">CORRER</HoldButton>
        <HoldButton code="Space" className="tp-shoot">CHUTE</HoldButton>
      </div>
    </div>
  )
}
