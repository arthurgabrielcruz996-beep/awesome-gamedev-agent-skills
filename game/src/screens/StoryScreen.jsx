import { useState } from 'react'
import { STORY } from '../data/story'
import { getTeam } from '../data/teams'
import { SHOTS } from '../game/constants'
import TeamBadge from '../components/TeamBadge'
import Icon, { CloseIcon } from '../components/Icon'

export default function StoryScreen({ story, onPlay, onBack }) {
  const [open, setOpen] = useState(null)
  const unlocked = Math.min(story?.unlocked || 1, STORY.chapters.length)
  const stars = story?.stars || {}
  const chapter = open ? STORY.chapters.find((c) => c.id === open) : null
  const club = getTeam(STORY.club)

  return (
    <div className="screen page-screen story-screen">
      <header className="page-head">
        <button className="icon-btn" onClick={onBack} aria-label="Voltar">
          <Icon name="back" size={18} />
        </button>
        <div>
          <small>MODO HISTÓRIA</small>
          <h1>{STORY.title}</h1>
        </div>
        <div className="story-club">
          <TeamBadge team={club} size={38} />
          <span>{club.name}</span>
        </div>
      </header>

      <p className="story-intro">{STORY.subtitle} Cada capítulo é uma partida com objetivos próprios.</p>

      <div className="chapter-list">
        {STORY.chapters.map((c) => {
          const locked = c.id > unlocked
          const earned = stars[c.id] || 0
          const opp = getTeam(c.opponent)
          return (
            <button
              key={c.id}
              className={`chapter-card ${locked ? 'locked' : ''} ${earned ? 'cleared' : ''}`}
              onClick={() => !locked && setOpen(c.id)}
            >
              <div className="chapter-num">{locked ? <Icon name="lock" size={18} /> : `0${c.id}`}</div>
              <div className="chapter-info">
                <small>CAPÍTULO {c.id}</small>
                <b>{c.title}</b>
                <span>{c.subtitle}</span>
                <div className="chapter-opp">
                  <TeamBadge team={opp} size={22} />
                  <em>vs {opp.short}</em>
                </div>
              </div>
              <div className="chapter-stars">
                {[1, 2, 3].map((n) => (
                  <span key={n} className={n <= earned ? 'star on' : 'star'}>★</span>
                ))}
              </div>
            </button>
          )
        })}
      </div>

      {chapter && (
        <div className="overlay" onClick={() => setOpen(null)}>
          <div className="panel story-panel" onClick={(e) => e.stopPropagation()}>
            <button className="icon-btn close" onClick={() => setOpen(null)} aria-label="Fechar">
              <CloseIcon />
            </button>
            <small className="panel-kicker">CAPÍTULO {chapter.id}</small>
            <h2>{chapter.title}</h2>
            <p className="panel-sub">{chapter.subtitle}</p>

            <div className="story-lines">
              {chapter.story.map((line, i) => (
                <div className="story-line" key={i}>
                  <b>{line.who}</b>
                  <p>{line.text}</p>
                </div>
              ))}
            </div>

            <div className="story-objectives">
              <h4>Objetivos do capítulo</h4>
              {chapter.objectives.map((o, i) => (
                <div className="objective" key={i}>
                  <span className="check">○</span>
                  <span>{o.label}</span>
                  {o.shot && <em style={{ color: SHOTS[o.shot]?.color }}>{SHOTS[o.shot]?.name}</em>}
                </div>
              ))}
            </div>

            <div className="story-meta">
              <span>Dificuldade: {chapter.difficulty}</span>
              <span>Recompensa: {chapter.reward.xp} XP</span>
            </div>

            <button className="btn primary wide" onClick={() => onPlay(chapter)}>
              Entrar em campo
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
