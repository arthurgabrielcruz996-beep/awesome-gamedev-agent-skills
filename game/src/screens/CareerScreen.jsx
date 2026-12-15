import { useState } from 'react'
import { getTeam } from '../data/teams'
import { computeTable, nextFixture, playerRating, POSITIONS } from '../lib/career'
import TeamBadge from '../components/TeamBadge'
import Icon from '../components/Icon'

export default function CareerScreen({ career, onPlay, onSimulate, onBack, onNewSeason, onReset }) {
  const [flash, setFlash] = useState(null)
  const club = getTeam(career.clubId)
  const fixture = nextFixture(career)
  const table = computeTable(career)
  const pos = table.findIndex((r) => r.id === career.clubId) + 1
  const p = career.player
  const rating = playerRating(career)
  const positionLabel = POSITIONS.find((x) => x.id === p.position)?.label || 'Atacante'
  const oppId = fixture ? (fixture.home === career.clubId ? fixture.away : fixture.home) : null
  const opponent = oppId ? getTeam(oppId) : null
  const atHome = fixture ? fixture.home === career.clubId : true
  const xpInLevel = p.xp % 380

  const simulate = () => {
    const res = onSimulate()
    if (res) setFlash(`Rodada simulada · ${res.goals} gol(s), ${res.assists} assistência(s) · nota ${res.rating}`)
  }

  return (
    <div className="screen page-screen career-screen">
      <header className="page-head">
        <button className="icon-btn" onClick={onBack} aria-label="Voltar">
          <Icon name="back" size={18} />
        </button>
        <div>
          <small>MODO CARREIRA · TEMPORADA {career.season}</small>
          <h1>{club.name}</h1>
        </div>
        <div className="career-rank">
          <b>{pos}º</b>
          <small>NA LIGA</small>
        </div>
      </header>

      {flash && <div className="flash">{flash}</div>}

      <div className="career-top">
        <section className="panel player-card">
          <div
            className="overall"
            style={{ background: `conic-gradient(#c8ff3d ${p.overall}%, rgba(255,255,255,0.08) 0)` }}
          >
            <span>{p.overall}</span>
            <small>GERAL</small>
          </div>
          <div className="player-info">
            <h3>{p.name}</h3>
            <p>{positionLabel} · {club.short}</p>
            <div className="stat-row">
              <div><b>{p.goals}</b><small>GOLS</small></div>
              <div><b>{p.assists}</b><small>ASSIST.</small></div>
              <div><b>{p.apps}</b><small>JOGOS</small></div>
              <div><b>{rating.toFixed(1)}</b><small>NOTA</small></div>
            </div>
            <div className="xp">
              <span style={{ width: `${(xpInLevel / 380) * 100}%` }} />
              <em>{xpInLevel}/380 XP</em>
            </div>
          </div>
        </section>

        <section className="panel next-card">
          {fixture && opponent ? (
            <>
              <small className="panel-kicker">PRÓXIMA PARTIDA · RODADA {career.round + 1}/{career.fixtures.length}</small>
              <div className="next-teams">
                <TeamBadge team={club} size={52} />
                <span className="vs">×</span>
                <TeamBadge team={opponent} size={52} />
              </div>
              <h3>{atHome ? 'Em casa' : 'Fora de casa'} contra {opponent.name}</h3>
              <p className="panel-sub">{opponent.stadium} · Overall {opponent.rating}</p>
              <div className="next-actions">
                <button className="btn primary" onClick={onPlay}>Jogar partida</button>
                <button className="btn ghost" onClick={simulate}>Simular rodada</button>
              </div>
            </>
          ) : (
            <p className="panel-sub">Temporada encerrada. Veja a classificação final.</p>
          )}
        </section>
      </div>

      <div className="career-grid">
        <section className="panel table-panel">
          <h3>Liga Elite</h3>
          <div className="table-scroll">
            <table className="league-table">
              <thead>
                <tr>
                  <th>#</th><th>Clube</th><th>J</th><th>V</th><th>E</th><th>D</th><th>GP</th><th>GC</th><th>PTS</th>
                </tr>
              </thead>
              <tbody>
                {table.map((r, i) => (
                  <tr key={r.id} className={r.id === career.clubId ? 'me' : ''}>
                    <td>{i + 1}</td>
                    <td>
                      <span className="table-club">
                        <TeamBadge team={r} size={20} /> {r.name}
                      </span>
                    </td>
                    <td>{r.p}</td>
                    <td>{r.w}</td>
                    <td>{r.d}</td>
                    <td>{r.l}</td>
                    <td>{r.gf}</td>
                    <td>{r.ga}</td>
                    <td className="pts">{r.pts}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <aside className="career-side">
          <section className="panel">
            <h3>Sala de troféus</h3>
            {career.trophies.length === 0 ? (
              <p className="panel-sub">Nenhum título ainda. A primeira taça está a uma temporada de distância.</p>
            ) : (
              <ul className="trophy-list">
                {career.trophies.map((t, i) => (
                  <li key={i}><Icon name="trophy" size={16} /> {t.title} · T{t.season}</li>
                ))}
              </ul>
            )}
          </section>
          <section className="panel">
            <h3>Histórico</h3>
            {career.history.length === 0 ? (
              <p className="panel-sub">Sua trajetória aparece aqui ao fim de cada temporada.</p>
            ) : (
              <ul className="history-list">
                {career.history.slice(-4).reverse().map((h, i) => (
                  <li key={i}>
                    <b>T{h.season}</b> {getTeam(h.clubId).short} · {h.position}º · {h.goals}G {h.assists}A
                  </li>
                ))}
              </ul>
            )}
          </section>
          <button className="btn ghost wide danger" onClick={onReset}>Apagar carreira</button>
        </aside>
      </div>

      {career.seasonEnded && (
        <div className="overlay">
          <div className="panel season-panel">
            <small className="panel-kicker">TEMPORADA {career.season} ENCERRADA</small>
            <h2>{career.lastChampion ? 'CAMPEÃO DA LIGA ELITE' : `${career.lastSeasonPosition}º LUGAR`}</h2>
            <p className="panel-sub">
              {career.lastChampion
                ? 'A taça é sua. Agora os gigantes europeus querem saber o seu nome.'
                : 'Temporada encerrada. Novas propostas podem mudar o rumo da sua carreira.'}
            </p>

            {career.offers && career.offers.length > 0 && (
              <>
                <h3>Propostas recebidas</h3>
                <div className="offers">
                  {career.offers.map((o) => {
                    const t = getTeam(o.clubId)
                    return (
                      <button key={o.clubId} className="offer-card" onClick={() => onNewSeason(o.clubId)}>
                        <TeamBadge team={t} size={38} />
                        <div>
                          <b>{t.name}</b>
                          <small>Overall {o.rating} · R$ {(o.wage / 1000).toFixed(0)}k/mês</small>
                        </div>
                        <span className="offer-go">→</span>
                      </button>
                    )
                  })}
                </div>
              </>
            )}

            <button className="btn primary wide" onClick={() => onNewSeason(null)}>
              Continuar no {club.name}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
