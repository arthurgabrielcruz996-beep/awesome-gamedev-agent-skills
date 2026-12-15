import { TEAMS, getTeam } from '../data/teams'
import { clamp, round1 } from './utils'

export const POSITIONS = [
  { id: 'ATA', label: 'Atacante', index: 9, hint: 'Dentro da área, farejando gol.' },
  { id: 'MEI', label: 'Meia', index: 7, hint: 'Cérebro do time, dono da última bola.' },
  { id: 'PD', label: 'Ponta Direita', index: 10, hint: 'Velocidade e drible pelo lado.' },
  { id: 'PE', label: 'Ponta Esquerda', index: 8, hint: 'Corte para dentro e finalização.' },
]

export function positionIndex(id) {
  return POSITIONS.find((p) => p.id === id)?.index ?? 9
}

function clone(obj) {
  return JSON.parse(JSON.stringify(obj))
}

function poisson(lambda) {
  const L = Math.exp(-lambda)
  let k = 0
  let p = 1
  do {
    k++
    p *= Math.random()
  } while (p > L && k < 9)
  return k - 1
}

export function makeFixtures(ids) {
  const arr = ids.slice()
  const n = arr.length
  const rounds = []
  for (let r = 0; r < n - 1; r++) {
    const pairs = []
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i]
      const b = arr[n - 1 - i]
      pairs.push(r % 2 === 0 ? { home: a, away: b } : { home: b, away: a })
    }
    rounds.push(pairs)
    arr.splice(1, 0, arr.pop())
  }
  return rounds
}

export function createCareer({ name, position, clubId }) {
  return {
    version: 1,
    player: {
      name: (name || '').trim() || 'Craque',
      position,
      overall: 67,
      xp: 0,
      goals: 0,
      assists: 0,
      apps: 0,
      ratingSum: 0,
      ratingCount: 0,
    },
    clubId,
    season: 1,
    round: 0,
    results: [],
    fixtures: makeFixtures(TEAMS.map((t) => t.id)),
    trophies: [],
    history: [],
    offers: null,
    seasonEnded: false,
    lastSeasonPosition: null,
    lastChampion: false,
    createdAt: Date.now(),
  }
}

export function nextFixture(career) {
  if (!career || career.round >= career.fixtures.length) return null
  return career.fixtures[career.round].find((f) => f.home === career.clubId || f.away === career.clubId) || null
}

export function computeTable(career) {
  const rows = TEAMS.map((t) => ({
    id: t.id,
    name: t.name,
    short: t.short,
    colors: t.colors,
    p: 0,
    w: 0,
    d: 0,
    l: 0,
    gf: 0,
    ga: 0,
    pts: 0,
  }))
  const map = new Map(rows.map((r) => [r.id, r]))
  for (const res of career.results) {
    const h = map.get(res.homeId)
    const a = map.get(res.awayId)
    if (!h || !a) continue
    h.p++
    a.p++
    h.gf += res.homeScore
    h.ga += res.awayScore
    a.gf += res.awayScore
    a.ga += res.homeScore
    if (res.homeScore > res.awayScore) {
      h.w++
      a.l++
      h.pts += 3
    } else if (res.homeScore < res.awayScore) {
      a.w++
      h.l++
      a.pts += 3
    } else {
      h.d++
      a.d++
      h.pts++
      a.pts++
    }
  }
  rows.sort((x, y) => y.pts - x.pts || y.gf - y.ga - (x.gf - x.ga) || y.gf - x.gf)
  return rows
}

function simulateScore(homeId, awayId) {
  const h = getTeam(homeId).rating
  const a = getTeam(awayId).rating
  const hExp = 1.3 * Math.pow(h / a, 3.4) * 1.12
  const aExp = 1.3 * Math.pow(a / h, 3.4)
  return [poisson(hExp), poisson(aExp)]
}

function finishSeason(c) {
  const table = computeTable(c)
  const pos = table.findIndex((r) => r.id === c.clubId) + 1
  c.lastSeasonPosition = pos
  c.lastChampion = pos === 1
  if (pos === 1) c.trophies.push({ season: c.season, title: 'Campeão da Liga Elite' })
  c.history.push({
    season: c.season,
    clubId: c.clubId,
    position: pos,
    goals: c.player.goals,
    assists: c.player.assists,
    overall: c.player.overall,
  })
  c.seasonEnded = true
  const currentRating = getTeam(c.clubId).rating
  const value = c.player.overall + c.player.goals * 0.7 + c.player.assists * 0.45
  const pool = TEAMS.filter((t) => t.id !== c.clubId && t.rating > currentRating + 1 && t.rating <= value + 7)
  pool.sort((a, b) => b.rating - a.rating)
  c.offers = pool.slice(0, 3).map((t) => ({
    clubId: t.id,
    rating: t.rating,
    wage: Math.round(t.rating * 1400 + value * 900),
  }))
}

export function completeRound(career, userResult) {
  const c = clone(career)
  const round = c.round
  const fixtures = c.fixtures[round]
  if (!fixtures) return { career: c, xp: 0, rating: 6, champion: false }

  const my = fixtures.find((f) => f.home === c.clubId || f.away === c.clubId)
  const userHome = my && my.home === c.clubId ? userResult.homeScore : userResult.awayScore
  const userAway = my && my.home === c.clubId ? userResult.awayScore : userResult.homeScore

  for (const f of fixtures) {
    if (my && f.home === my.home && f.away === my.away) {
      c.results.push({ round, homeId: f.home, awayId: f.away, homeScore: userHome, awayScore: userAway })
    } else {
      const [h, a] = simulateScore(f.home, f.away)
      c.results.push({ round, homeId: f.home, awayId: f.away, homeScore: h, awayScore: a })
    }
  }

  const won = userHome > userAway
  const draw = userHome === userAway
  c.player.apps++
  c.player.goals += userResult.userGoals || 0
  c.player.assists += userResult.userAssists || 0
  const rating = clamp(6.2 + (userResult.userGoals || 0) * 1.1 + (userResult.userAssists || 0) * 0.7 + (won ? 0.5 : draw ? 0.2 : -0.3), 4, 10)
  c.player.ratingSum += rating
  c.player.ratingCount++
  const xp = 40 + (won ? 60 : draw ? 30 : 10) + (userResult.userGoals || 0) * 45 + (userResult.userAssists || 0) * 25
  c.player.xp += xp
  c.player.overall = Math.min(96, 67 + Math.floor(c.player.xp / 380))
  c.round++
  if (c.round >= c.fixtures.length) finishSeason(c)
  return { career: c, xp, rating: round1(rating), champion: c.lastChampion && c.seasonEnded }
}

export function simulateRound(career) {
  const c = clone(career)
  const round = c.round
  const fixtures = c.fixtures[round]
  if (!fixtures) return { career: c, xp: 0, rating: 6 }

  const my = fixtures.find((f) => f.home === c.clubId || f.away === c.clubId)
  let myHome = 0
  let myAway = 0
  let goals = 0
  let assists = 0

  for (const f of fixtures) {
    const [h, a] = simulateScore(f.home, f.away)
    c.results.push({ round, homeId: f.home, awayId: f.away, homeScore: h, awayScore: a })
    if (my && f.home === my.home && f.away === my.away) {
      myHome = h
      myAway = a
      goals = poisson(0.25 + c.player.overall / 110)
      assists = poisson(0.12 + c.player.overall / 220)
    }
  }

  const won = myHome > myAway
  const draw = myHome === myAway
  c.player.apps++
  c.player.goals += goals
  c.player.assists += assists
  const rating = clamp(6.1 + goals * 1.1 + assists * 0.7 + (won ? 0.5 : draw ? 0.2 : -0.3), 4, 10)
  c.player.ratingSum += rating
  c.player.ratingCount++
  const xp = 30 + (won ? 50 : draw ? 25 : 10) + goals * 40 + assists * 22
  c.player.xp += xp
  c.player.overall = Math.min(96, 67 + Math.floor(c.player.xp / 380))
  c.round++
  if (c.round >= c.fixtures.length) finishSeason(c)
  return { career: c, xp, rating: round1(rating), goals, assists, champion: c.lastChampion && c.seasonEnded }
}

export function startNewSeason(career, newClubId) {
  const c = clone(career)
  if (newClubId) c.clubId = newClubId
  c.season++
  c.round = 0
  c.results = []
  c.fixtures = makeFixtures(TEAMS.map((t) => t.id))
  c.offers = null
  c.seasonEnded = false
  c.lastSeasonPosition = null
  c.lastChampion = false
  return c
}

export function playerRating(career) {
  const p = career.player
  return p.ratingCount ? round1(p.ratingSum / p.ratingCount) : 6
}
