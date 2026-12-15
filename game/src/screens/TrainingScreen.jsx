import { SHOT_ORDER, SHOTS } from '../game/constants'
import Icon from '../components/Icon'

export default function TrainingScreen({ best, onStart, onBack }) {
  return (
    <div className="screen page-screen">
      <header className="page-head">
        <button className="icon-btn" onClick={onBack} aria-label="Voltar">
          <Icon name="back" size={18} />
        </button>
        <div>
          <small>TREINO</small>
          <h1>Centro de aperfeiçoamento</h1>
        </div>
        <div className="best-score">
          <small>RECORDE</small>
          <b>{best || 0}</b>
        </div>
      </header>

      <div className="training-hero panel">
        <div>
          <h2>Treino de finalização</h2>
          <p className="panel-sub">
            90 segundos. Um alvo acende dentro do gol. Acerte com o chute certo e some pontos. Use as fintas para
            criar espaço antes de bater.
          </p>
          <div className="training-rules">
            <span><b>+100</b> no alvo aceso</span>
            <span><b>+25</b> em qualquer gol</span>
            <span><b>90s</b> de treino</span>
          </div>
          <button className="btn primary" onClick={onStart}>Começar treino</button>
        </div>
        <div className="training-badge">
          <Icon name="target" size={64} />
        </div>
      </div>

      <h3 className="section-title">Chutes especiais</h3>
      <div className="shot-cards">
        {SHOT_ORDER.map((id) => (
          <div className="shot-card" key={id} style={{ '--shot': SHOTS[id].color }}>
            <span className="shot-key">{SHOTS[id].key}</span>
            <b>{SHOTS[id].name}</b>
            <p>{SHOTS[id].desc}</p>
          </div>
        ))}
      </div>

      <h3 className="section-title">Fintas</h3>
      <div className="finta-cards">
        <div className="finta-card"><kbd>Z</kbd><b>Elástico</b><p>Explode para o lado e deixa o marcador no chão.</p></div>
        <div className="finta-card"><kbd>V</kbd><b>Chapéu</b><p>Joga a bola por cima e corre para receber.</p></div>
        <div className="finta-card"><kbd>B</kbd><b>Corte seco</b><p>Muda de direção em 90° com a bola colada.</p></div>
      </div>
    </div>
  )
}
