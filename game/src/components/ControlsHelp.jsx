import { SHOT_ORDER, SHOTS } from '../game/constants'
import { CloseIcon } from './Icon'

const ROWS = [
  ['WASD / Setas', 'Mover o jogador'],
  ['Shift', 'Correr (gasta fôlego)'],
  ['Espaço (segurar)', 'Carregar o chute — solte para bater'],
  ['1 · 2 · 3 · 4', 'Colocada · Trivela · Cavadinha · Superchute'],
  ['A / D durante o chute', 'Mirar no canto'],
  ['X', 'Passe rasteiro'],
  ['C', 'Passe aéreo / cruzamento'],
  ['Z', 'Finta: elástico'],
  ['V', 'Finta: chapéu'],
  ['B', 'Finta: corte seco'],
  ['Q', 'Trocar de jogador'],
  ['Esc / P', 'Pausar'],
]

export default function ControlsHelp({ onClose }) {
  return (
    <div className="overlay" onClick={onClose}>
      <div className="panel controls-panel" onClick={(e) => e.stopPropagation()}>
        <button className="icon-btn close" onClick={onClose} aria-label="Fechar">
          <CloseIcon />
        </button>
        <h2>Controles</h2>
        <p className="panel-sub">No ataque, segure Espaço e escolha o tipo de chute. A linha pontilhada mostra a trajetória.</p>
        <p className="panel-sub">
          No celular: direcional à esquerda, segure CHUTAR e solte para bater, e os botões à direita fazem passe, cruzamento,
          finta, troca de jogador e corrida.
        </p>
        <div className="controls-grid">
          {ROWS.map(([key, label]) => (
            <div className="control-row" key={key}>
              <kbd>{key}</kbd>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <h3>Chutes especiais</h3>
        <div className="shot-legend">
          {SHOT_ORDER.map((id) => (
            <div className="legend-item" key={id}>
              <span className="legend-dot" style={{ background: SHOTS[id].color }} />
              <div>
                <b>{SHOTS[id].name}</b>
                <small>{SHOTS[id].desc}</small>
              </div>
            </div>
          ))}
        </div>
        <button className="btn primary wide" onClick={onClose}>
          Entendi
        </button>
      </div>
    </div>
  )
}
