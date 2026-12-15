// Liga Elite — clubes fictícios inspirados no futebol mundial.
// Cada clube tem elenco determinístico (mesmo clube = mesmos jogadores).

const FIRST = [
  'Rafael', 'Diego', 'Lucas', 'Gabriel', 'Matheus', 'Bruno', 'Thiago', 'Caio', 'Vinícius', 'João',
  'Pedro', 'Igor', 'André', 'Felipe', 'Rodrigo', 'Marcelo', 'Leandro', 'Everton', 'Yuri', 'Kauã',
  'Enzo', 'Léo', 'Danilo', 'Fábio', 'Gustavo', 'Henrique', 'Iago', 'Júlio', 'Murilo', 'Otávio',
  'Renan', 'Samuel', 'Tales', 'Vitor', 'Wesley', 'Adriano', 'Breno', 'Cauê', 'Davi', 'Elias',
  'Guilherme', 'Hugo', 'Ítalo', 'Jonas', 'Kevin', 'Luan', 'Miguel', 'Nícolas', 'Pablo', 'Ruan',
  'Álvaro', 'Marco', 'Iker', 'Pau', 'Nil', 'Adrià', 'Ethan', 'Jack', 'Owen', 'Théo',
  'Amine', 'Lukas', 'Felix', 'Jonas', 'Callum', 'Liam', 'Rhys', 'Matteo', 'Lorenzo', 'Dario',
]

const LAST = [
  'Silva', 'Souza', 'Oliveira', 'Costa', 'Pereira', 'Almeida', 'Rocha', 'Ribeiro', 'Carvalho', 'Gomes',
  'Martins', 'Araújo', 'Barbosa', 'Cardoso', 'Correia', 'Cunha', 'Dias', 'Duarte', 'Esteves', 'Farias',
  'Fernandes', 'Freitas', 'Gonçalves', 'Lima', 'Lopes', 'Macedo', 'Machado', 'Marques', 'Melo', 'Mendes',
  'Monteiro', 'Moraes', 'Nascimento', 'Neves', 'Nunes', 'Pinto', 'Ramos', 'Reis', 'Santos', 'Teixeira',
  'Vieira', 'Xavier', 'Zanetti', 'Moretti', 'Rossi', 'Bianchi', 'Muller', 'Schmidt', 'Dubois', 'Laurent',
  'Reyes', 'Vidal', 'Salas', 'Ferrer', 'Roca', 'Costa', 'Cole', 'Mercer', 'Hale', 'Marchand',
  'Bernard', 'Rahal', 'Brandt', 'Wagner', 'Keller', 'Reid', 'Doyle', 'Bennett', 'Riva', 'Greco',
  'Fontana', 'Bento', 'Camargo', 'Tavares', 'Prado', 'Salles', 'Moura',
]

const POSITIONS = ['GOL', 'LE', 'ZAG', 'ZAG', 'LD', 'VOL', 'MEI', 'MEI', 'PE', 'ATA', 'PD']
const NUMBERS = [1, 6, 4, 3, 2, 5, 8, 10, 7, 9, 11]

function hashString(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed) {
  let a = seed
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const RAW_TEAMS = [
  {
    id: 'real-castilla', name: 'Real Castilla', short: 'RCA', city: 'Madri', country: 'ESP',
    rating: 89, stadium: 'Estádio Corona',
    colors: { primary: '#f2f5f7', secondary: '#1b2438', accent: '#d8b45a', gk: '#3ddc84' },
    stars: ['Álvaro Reyes', 'Marco Vidal', 'Iker Salas'],
  },
  {
    id: 'blau-barcelona', name: 'Blau Barcelona', short: 'BLA', city: 'Barcelona', country: 'ESP',
    rating: 88, stadium: 'Camp Blau',
    colors: { primary: '#1e3f9e', secondary: '#a3123a', accent: '#ffcf5c', gk: '#ff9f1c' },
    stars: ['Pau Ferrer', 'Nil Roca', 'Adrià Costa'],
  },
  {
    id: 'manchester-sky', name: 'Manchester Sky', short: 'MSK', city: 'Manchester', country: 'ENG',
    rating: 88, stadium: 'Sky Park',
    colors: { primary: '#6cc4ef', secondary: '#10233f', accent: '#ffffff', gk: '#ffd166' },
    stars: ['Ethan Cole', 'Jack Mercer', 'Owen Hale'],
  },
  {
    id: 'paris-bleu', name: 'Paris Bleu', short: 'PBL', city: 'Paris', country: 'FRA',
    rating: 88, stadium: 'Parc Bleu',
    colors: { primary: '#0d1b3e', secondary: '#c1123f', accent: '#e8eefc', gk: '#7ef2b0' },
    stars: ['Théo Marchand', 'Lucas Bernard', 'Amine Rahal'],
  },
  {
    id: 'munique-rot', name: 'Munique Rot', short: 'MRO', city: 'Munique', country: 'GER',
    rating: 87, stadium: 'Rot Arena',
    colors: { primary: '#c8102e', secondary: '#ffffff', accent: '#0d1b3e', gk: '#3fe0ff' },
    stars: ['Lukas Brandt', 'Felix Wagner', 'Jonas Keller'],
  },
  {
    id: 'mersey-red', name: 'Mersey Red', short: 'MRD', city: 'Liverpool', country: 'ENG',
    rating: 87, stadium: 'Mersey Ground',
    colors: { primary: '#b3122c', secondary: '#f5f0e6', accent: '#0d1b3e', gk: '#ffd166' },
    stars: ['Callum Reid', 'Liam Doyle', 'Rhys Bennett'],
  },
  {
    id: 'milano-nero', name: 'Milano Nero', short: 'MNE', city: 'Milão', country: 'ITA',
    rating: 86, stadium: 'San Nero',
    colors: { primary: '#12131a', secondary: '#c1123f', accent: '#e8eefc', gk: '#8ecbff' },
    stars: ['Matteo Riva', 'Lorenzo Greco', 'Dario Fontana'],
  },
  {
    id: 'rio-rubro', name: 'Rio Rubro', short: 'RIO', city: 'Rio de Janeiro', country: 'BRA',
    rating: 84, stadium: 'Arena Rubra',
    colors: { primary: '#c8102e', secondary: '#111111', accent: '#ffffff', gk: '#c8ff3d' },
    stars: ['Rafael Moura', 'Diego Salles', 'Kaio Prado'],
  },
  {
    id: 'verde-palmeira', name: 'Verde Palmeira', short: 'VPA', city: 'São Paulo', country: 'BRA',
    rating: 83, stadium: 'Palmeira Park',
    colors: { primary: '#1f7a3a', secondary: '#f5f7f2', accent: '#d8b45a', gk: '#ff9f1c' },
    stars: ['Vitor Hugo', 'Caio Bento', 'Marcelo Tavares'],
  },
  {
    id: 'tricolor-paulista', name: 'Tricolor Paulista', short: 'TRI', city: 'São Paulo', country: 'BRA',
    rating: 82, stadium: 'Morumbi Tricolor',
    colors: { primary: '#c8102e', secondary: '#111111', accent: '#f5f0e6', gk: '#3fe0ff' },
    stars: ['Lucas Freitas', 'Danilo Rocha', 'Igor Camargo'],
  },
  {
    id: 'alvinegro-sp', name: 'Alvinegro SP', short: 'ALV', city: 'São Paulo', country: 'BRA',
    rating: 81, stadium: 'Arena Alva',
    colors: { primary: '#15161c', secondary: '#f5f5f5', accent: '#c8ff3d', gk: '#ffd166' },
    stars: ['Yuri Mendes', 'Renan Silva', 'Everton Dias'],
  },
  {
    id: 'porto-azul', name: 'Porto Azul', short: 'PAZ', city: 'Porto Alegre', country: 'BRA',
    rating: 80, stadium: 'Arena Azul',
    colors: { primary: '#1b4fa8', secondary: '#0b0d14', accent: '#3fe0ff', gk: '#ff9f1c' },
    stars: ['Bruno Vidal', 'Kauã Martins', 'Léo Zanetti'],
  },
]

function makeSquad(team) {
  const rnd = mulberry32(hashString(team.id))
  const used = new Set()
  const stars = team.stars.slice()
  const squad = []
  for (let i = 0; i < POSITIONS.length; i++) {
    let name
    if ((i === 9 || i === 7 || i === 10) && stars.length) {
      name = stars.shift()
    } else {
      let guard = 0
      do {
        name = `${FIRST[(rnd() * FIRST.length) | 0]} ${LAST[(rnd() * LAST.length) | 0]}`
        guard++
      } while (used.has(name) && guard < 40)
    }
    used.add(name)
    squad.push({ name, number: NUMBERS[i], pos: POSITIONS[i] })
  }
  return squad
}

export const TEAMS = RAW_TEAMS.map((t) => ({
  ...t,
  squad: makeSquad(t),
  badge: t.short,
}))

export const STARTER_CLUBS = ['porto-azul', 'alvinegro-sp', 'tricolor-paulista', 'verde-palmeira']

export function getTeam(id) {
  return TEAMS.find((t) => t.id === id) || TEAMS[0]
}

function hexToRgb(hex) {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

function colorDistance(a, b) {
  const [r1, g1, b1] = hexToRgb(a)
  const [r2, g2, b2] = hexToRgb(b)
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2) / 441.7
}

/** Escolhe uniformes com contraste entre os dois clubes. */
export function pickKits(home, away) {
  const homeColors = { ...home.colors, shorts: home.colors.secondary, socks: home.colors.primary }
  let awayPrimary = away.colors.primary
  if (colorDistance(homeColors.primary, awayPrimary) < 0.42) awayPrimary = away.colors.secondary
  if (colorDistance(homeColors.primary, awayPrimary) < 0.42) awayPrimary = away.colors.accent
  const awayColors = {
    ...away.colors,
    primary: awayPrimary,
    shorts: awayPrimary === away.colors.secondary ? away.colors.primary : away.colors.secondary,
    socks: awayPrimary,
  }
  return { homeColors, awayColors }
}
