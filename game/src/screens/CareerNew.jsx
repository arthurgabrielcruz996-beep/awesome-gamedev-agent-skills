import { useState } from 'react'
import { STARTER_CLUBS, getTeam } from '../data/teams'
import { POSITIONS } from '../lib/career'
import TeamBadge from '../components/TeamBadge'
import Icon from '../components/Icon'

export default function CareerNew({ onStart, onBack }) {
  const [name, setName] = useState('')
  const [position, setPosition] = useState('ATA')
  const [clubId, setClubId] = useState(STARTER_CLUBS[0])

  return (
    <div className="screen page-screen">
      <header className="page-head">
        <button className="icon-btn" onClick={onBack} aria-label="Voltar">
          <Icon name="back" size={18} />
        </button>
        <div>
          <small>MODO CARREIRA</small>
          <h1>Crie seu craque</h1>
        </div>
      </header>

      <div className="career-new">
        <section className="panel">
          <label className="field-label" htmlFor="player-name">Nome do jogador</label>
          <input
            id="player-name"
            className="input"
            value={name}
            maxLength={18}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Rafael Moura"
          />

          <label className="field-label">Posição</label>
          <div className="pos-grid">
            {POSITIONS.map((p) => (
              <button
                key={p.id}
                className={position === p.id ? 'pos-card active' : 'pos-card'}
                onClick={() => setPosition(p.id)}
              >
                <b>{p.label}</b>
                <small>{p.hint}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="panel">
          <label className="field-label">Clube inicial</label>
          <p className="panel-sub">Comece pequeno. A Liga Elite inteira está olhando.</p>
          <div className="club-grid">
            {STARTER_CLUBS.map((id) => {
              const t = getTeam(id)
              return (
                <button
                  key={id}
                  className={clubId === id ? 'club-card active' : 'club-card'}
                  onClick={() => setClubId(id)}
                >
                  <TeamBadge team={t} size={40} />
                  <span>
                    <b>{t.name}</b>
                    <small>{t.stadium}</small>
                  </span>
                  <span className="rating">{t.rating}</span>
                </button>
              )
            })}
          </div>
        </section>
      </div>

      <div className="page-actions">
        <button className="btn primary" onClick={() => onStart({ name, position, clubId })}>
          Começar carreira
        </button>
      </div>
    </div>
  )
}
