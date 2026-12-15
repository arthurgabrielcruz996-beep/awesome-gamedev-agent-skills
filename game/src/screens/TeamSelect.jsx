import { useState } from 'react'
import { TEAMS, getTeam } from '../data/teams'
import TeamBadge from '../components/TeamBadge'
import Icon from '../components/Icon'

const DIFFS = [
  ['amador', 'Amador'],
  ['profissional', 'Profissional'],
  ['lenda', 'Lenda'],
]

export default function TeamSelect({ onStart, onBack, defaultDifficulty = 'profissional' }) {
  const [homeId, setHomeId] = useState('rio-rubro')
  const [awayId, setAwayId] = useState('real-castilla')
  const [active, setActive] = useState('home')
  const [difficulty, setDifficulty] = useState(defaultDifficulty)

  const home = getTeam(homeId)
  const away = getTeam(awayId)

  const pick = (id) => {
    if (active === 'home') {
      setHomeId(id)
      if (id === awayId) setAwayId(TEAMS.find((t) => t.id !== id).id)
    } else {
      setAwayId(id)
      if (id === homeId) setHomeId(TEAMS.find((t) => t.id !== id).id)
    }
  }

  return (
    <div className="screen page-screen">
      <header className="page-head">
        <button className="icon-btn" onClick={onBack} aria-label="Voltar">
          <Icon name="back" size={18} />
        </button>
        <div>
          <small>PARTIDA RÁPIDA</small>
          <h1>Escolha o confronto</h1>
        </div>
      </header>

      <div className="select-tabs">
        <button className={active === 'home' ? 'tab active' : 'tab'} onClick={() => setActive('home')}>
          Seu clube <b>{home.short}</b>
        </button>
        <button className={active === 'away' ? 'tab active' : 'tab'} onClick={() => setActive('away')}>
          Adversário <b>{away.short}</b>
        </button>
      </div>

      <div className="team-grid">
        {TEAMS.map((t) => {
          const selected = active === 'home' ? t.id === homeId : t.id === awayId
          return (
            <button key={t.id} className={`team-card ${selected ? 'selected' : ''}`} onClick={() => pick(t.id)}>
              <TeamBadge team={t} size={42} />
              <span className="team-card-info">
                <b>{t.name}</b>
                <small>{t.city} · {t.country}</small>
              </span>
              <span className="rating">{t.rating}</span>
            </button>
          )
        })}
      </div>

      <div className="select-footer">
        <div className="matchup">
          <TeamBadge team={home} size={36} />
          <b>{home.short}</b>
          <span>×</span>
          <b>{away.short}</b>
          <TeamBadge team={away} size={36} />
        </div>
        <div className="diff-picker compact">
          <small>DIFICULDADE</small>
          {DIFFS.map(([id, label]) => (
            <button
              key={id}
              className={difficulty === id ? 'pill active' : 'pill'}
              onClick={() => setDifficulty(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <button className="btn primary" onClick={() => onStart(homeId, awayId, difficulty)}>
          Entrar em campo
        </button>
      </div>
    </div>
  )
}
