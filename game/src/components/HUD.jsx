import { SHOTS, SHOT_ORDER } from '../game/constants'
import { isObjectiveDone } from '../lib/objectives'
import { tapVirtual } from '../game/input'
import TeamBadge from './TeamBadge'
import Icon from './Icon'

const touch = typeof window !== 'undefined' && navigator.maxTouchPoints > 0

export default function HUD({ hud, config }) {
  const objectives = config.objectives || []
  const minute = hud.training ? `${hud.training.timeLeft}s` : `${hud.minute}'`
  const halfLabel = hud.training ? 'TREINO' : hud.half === 1 ? '1º TEMPO' : '2º TEMPO'
  const shot = SHOTS[hud.shotType] || SHOTS.colocada

  return (
    <div className="hud">
      <div className="hud-top">
        <div className="scoreboard">
          <TeamBadge team={config.homeTeam} size={40} colors={config.homeColors} />
          <span className="score-num">{hud.score[0]}</span>
          <div className="clock">
            <b>{minute}</b>
            <small>{halfLabel}</small>
          </div>
          <span className="score-num">{hud.score[1]}</span>
          <TeamBadge team={config.awayTeam} size={40} colors={config.awayColors} />
        </div>
        {hud.training && (
          <div className="training-score">
            <small>PONTOS</small>
            <b>{hud.training.score}</b>
          </div>
        )}
        <div className="possession-bar" title="Posse de bola">
          <span style={{ width: `${hud.possession[0]}%` }} />
          <em>{hud.possession[0]}% · {hud.possession[1]}%</em>
        </div>
      </div>

      <div className="feed">
        {hud.feed.map((f) => (
          <div key={f.id} className={`feed-item ${f.kind}`}>
            {f.kind === 'narration' && <Icon name="mic" size={12} />}
            {f.text}
          </div>
        ))}
      </div>

      {objectives.length > 0 && (
        <div className="objectives-card">
          <h4>Objetivos</h4>
          {objectives.map((o, i) => {
            const done = isObjectiveDone(o, hud)
            return (
              <div key={i} className={`objective ${done ? 'done' : ''}`}>
                <span className="check">{done ? '✓' : '○'}</span>
                <span>{o.label}</span>
              </div>
            )
          })}
        </div>
      )}

      <div className="hud-bottom">
        <div className="player-chip">
          <span className="shirt">{hud.selectedNumber}</span>
          <div className="player-meta">
            <b>{hud.selectedName}</b>
            <small>{config.lockAvatar ? 'SEU JOGADOR' : 'EM CAMPO'}</small>
          </div>
          <div className="stamina" title="Fôlego">
            <span style={{ width: `${hud.stamina}%`, background: hud.stamina < 30 ? '#ff7a7a' : '#c8ff3d' }} />
          </div>
        </div>

        <div className="shot-panel">
          <div className="shot-types">
            {SHOT_ORDER.map((id) => (
              <button
                type="button"
                key={id}
                className={`shot-pill ${hud.shotType === id ? 'active' : ''}`}
                style={{ '--shot': SHOTS[id].color }}
                onClick={() => tapVirtual(`Digit${SHOTS[id].key}`)}
              >
                <em>{SHOTS[id].key}</em>
                {SHOTS[id].name}
              </button>
            ))}
          </div>
          <div className={`power-bar ${hud.charging ? 'on' : ''}`}>
            <span className="power-fill" style={{ width: `${Math.round(hud.charge * 100)}%`, background: shot.color }} />
            <span className="power-label">
              {hud.charging ? `POTÊNCIA ${Math.round(hud.charge * 100)}%` : touch ? 'SEGURE O BOTÃO DE CHUTE' : 'SEGURE ESPAÇO PARA CHUTAR'}
            </span>
          </div>
          {hud.charging && (
            <div className="aim-row">
              <span className="aim-arrow">◀</span>
              <div className="aim-track">
                <i style={{ left: `${50 + hud.aim * 42}%`, background: shot.color }} />
              </div>
              <span className="aim-arrow">▶</span>
              <span className="aim-hint">{touch ? '◀ ▶ para mirar' : 'A / D para mirar'}</span>
            </div>
          )}
        </div>

        <div className="hud-hint">
          <span><kbd>ESPAÇO</kbd> chutar</span>
          <span><kbd>X</kbd> passe</span>
          <span><kbd>Z</kbd><kbd>V</kbd><kbd>B</kbd> fintas</span>
        </div>
      </div>
    </div>
  )
}
