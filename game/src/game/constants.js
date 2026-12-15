export const FIELD = {
  length: 105,
  width: 68,
  halfL: 52.5,
  halfW: 34,
  goalW: 7.32,
  goalH: 2.44,
  goalDepth: 2.2,
  penaltyDepth: 16.5,
  penaltyW: 40.32,
  sixDepth: 5.5,
  sixW: 18.32,
  circleR: 9.15,
}

export const BALL = {
  radius: 0.11,
  gravity: 9.81,
  magnus: 0.0024,
  airDrag: 0.05,
  groundDrag: 1.2,
  bounce: 0.62,
}

export const SHOTS = {
  colocada: {
    id: 'colocada', key: '1', name: 'Colocada', short: 'COL',
    speed: [19, 25], height: 0.5, spin: 45, spread: 1.6, stamina: 10,
    highArc: false, color: '#7ef2b0',
    desc: 'Coloca a bola no canto com efeito.',
  },
  trivela: {
    id: 'trivela', key: '2', name: 'Trivela', short: 'TRI',
    speed: [23, 29], height: 0.85, spin: 90, spread: 2.6, stamina: 14,
    highArc: false, color: '#8ecbff',
    desc: 'Curva forte com a parte de fora do pé.',
  },
  cavadinha: {
    id: 'cavadinha', key: '3', name: 'Cavadinha', short: 'CAV',
    speed: [14, 18], height: 2.0, spin: 12, spread: 2.6, stamina: 12,
    highArc: false, color: '#ffd479',
    desc: 'Cobre o goleiro com um toque por cima.',
  },
  superchute: {
    id: 'superchute', key: '4', name: 'Superchute', short: 'SUP',
    speed: [31, 38], height: 1.15, spin: 6, spread: 5.5, stamina: 24,
    highArc: false, color: '#ff7a7a',
    desc: 'Explosão máxima. Potência brutal, precisão menor.',
  },
}

export const SHOT_ORDER = ['colocada', 'trivela', 'cavadinha', 'superchute']

export const DIFFICULTY = {
  amador: { id: 'amador', label: 'Amador', aiSpeed: 0.9, passError: 0.1, shotError: 1.6, tackle: 0.4, gk: 0.85, decide: 0.4 },
  profissional: { id: 'profissional', label: 'Profissional', aiSpeed: 1.0, passError: 0.06, shotError: 1.0, tackle: 0.55, gk: 1.0, decide: 0.26 },
  lenda: { id: 'lenda', label: 'Lenda', aiSpeed: 1.08, passError: 0.03, shotError: 0.7, tackle: 0.7, gk: 1.18, decide: 0.18 },
}

// 4-3-3 — x: fração do próprio gol ao gol adversário, z: lado do campo (-1..1)
export const FORMATION = [
  [0.03, 0.0],   // GOL
  [0.26, -0.72], // LE
  [0.2, -0.26],  // ZAG
  [0.2, 0.26],   // ZAG
  [0.26, 0.72],  // LD
  [0.38, 0.0],   // VOL
  [0.46, -0.32], // MEI
  [0.46, 0.32],  // MEI
  [0.7, -0.78],  // PE
  [0.78, 0.0],   // ATA
  [0.7, 0.78],   // PD
]

export const HALF_SECONDS = 150
export const TRAINING_SECONDS = 90
