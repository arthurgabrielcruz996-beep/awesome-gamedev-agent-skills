import { evaluateObjectives, starsFor } from '../lib/objectives'
import { SHOTS } from '../game/constants'
import TeamBadge from './TeamBadge'

function StatBar({ label, home, away, suffix = '' }) {
  const total = Math.max(1, home + away)
  const hp = Math.round((home / total) * 100)
  return (
    <div className="stat-line">
      <span className="stat-val">{home}{suffix}</span>
      <div className="stat-track">
        <span style={{ width: `${hp}%` }} />
      </div>
      <span className="stat-val right">{away}{suffix}</span>
      <small>{label}</small>
    </div>
  )
}

export default function PostMatch({ result, summary, objectives, onContinue, onReplay, onExit }) {
  const evaluation = objectives ? evaluateObjectives(objectives, result) : []
  const stars = objectives ? starsFor(evaluation) : summary?.stars || 0
  const won = result.home.score > result.away.score
  const draw = result.home.score === result.away.score
  const training = result.mode === 'training'

  return (
    <div className="overlay result-overlay">
      <div className="result-panel">
        <div className="result-kicker">
          {training ? 'TREINO ENCERRADO' : won ? 'VITÓRIA' : draw ? 'EMPATE' : 'DERROTA'}
        </div>

        {training ? (
          <div className="training-result">
            <b>{result.trainingScore}</b>
            <small>PONTOS</small>
            {summary?.best !== undefined && <em>Recorde: {summary.best}</em>}
          </div>
        ) : (
          <div className="result-head">
            <TeamBadge team={result.home} size={56} colors={result.home.colors} />
            <div className="result-score">
              <b>{result.home.score}</b>
              <span>×</span>
              <b>{result.away.score}</b>
            </div>
            <TeamBadge team={result.away} size={56} colors={result.away.colors} />
          </div>
        )}

        {stars > 0 && (
          <div className="stars">
            {[1, 2, 3].map((n) => (
              <span key={n} className={n <= stars ? 'star on' : 'star'}>★</span>
            ))}
          </div>
        )}

        {summary?.message && <p className="result-message">{summary.message}</p>}

        {evaluation.length > 0 && (
          <div className="result-objectives">
            {evaluation.map((o, i) => (
              <div key={i} className={`objective ${o.done ? 'done' : ''}`}>
                <span className="check">{o.done ? '✓' : '✕'}</span>
                <span>{o.label}</span>
              </div>
            ))}
          </div>
        )}

        {result.goals.length > 0 && (
          <div className="goal-list">
            {result.goals.map((g, i) => (
              <div className="goal-row" key={i}>
                <span className="goal-min">{g.minute}'</span>
                <span className="goal-scorer">{g.scorer}</span>
                <span className="goal-type" style={{ color: SHOTS[g.type]?.color || '#8ea3c2' }}>
                  {SHOTS[g.type]?.name || 'Gol'}
                </span>
              </div>
            ))}
          </div>
        )}

        {!training && (
          <div className="stats-block">
            <StatBar label="Posse de bola" home={result.possession[0]} away={result.possession[1]} suffix="%" />
            <StatBar label="Finalizações" home={result.home.stats.shots} away={result.away.stats.shots} />
            <StatBar label="No alvo" home={result.home.stats.onTarget} away={result.away.stats.onTarget} />
            <StatBar label="Passes" home={result.home.stats.passes} away={result.away.stats.passes} />
            <StatBar label="Fintas" home={result.home.stats.fintas} away={result.away.stats.fintas} />
          </div>
        )}

        <div className="result-actions">
          <button className="btn primary" onClick={onContinue}>Continuar</button>
          <button className="btn ghost" onClick={onReplay}>Jogar novamente</button>
          <button className="btn ghost" onClick={onExit}>Menu</button>
        </div>
      </div>
    </div>
  )
}
