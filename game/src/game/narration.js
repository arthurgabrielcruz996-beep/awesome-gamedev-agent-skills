const GOAL_LINES = [
  'Gol de {n}! Que golaço!',
  'Gooool de {n}! A torcida vai ao delírio!',
  'É gol de {n}! Que jogada!',
]

const SUPER_LINES = [
  'Superchute de {n}!',
  'Lá vem o superchute de {n}!',
  'Superchute de {n}! Que bomba!',
]

function pick(lines, name) {
  const line = lines[Math.floor(Math.random() * lines.length)]
  return line.replace('{n}', name)
}

class Narrator {
  constructor() {
    this.enabled = true
    this.supported = typeof window !== 'undefined' && 'speechSynthesis' in window
    this.voice = null
    this.lastKey = ''
    this.lastAt = 0
  }

  init() {
    if (!this.supported) return
    const pickVoice = () => {
      const voices = window.speechSynthesis.getVoices?.() || []
      this.voice =
        voices.find((v) => /^pt[-_]br/i.test(v.lang)) ||
        voices.find((v) => /^pt/i.test(v.lang)) ||
        null
    }
    try {
      pickVoice()
      window.speechSynthesis.addEventListener?.('voiceschanged', pickVoice)
    } catch {
      this.voice = null
    }
  }

  setEnabled(on) {
    this.enabled = on
    if (!on) this.stop()
  }

  stop() {
    if (!this.supported) return
    try {
      window.speechSynthesis.cancel()
    } catch {
      /* sem suporte: a legenda na tela continua */
    }
  }

  say(text, { key = '', pitch = 1.05, rate = 1.12 } = {}) {
    if (!text) return text
    const now = Date.now()
    if (key && key === this.lastKey && now - this.lastAt < 900) return text
    this.lastKey = key
    this.lastAt = now
    if (!this.enabled || !this.supported) return text
    try {
      const synth = window.speechSynthesis
      synth.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      if (this.voice) utter.voice = this.voice
      utter.lang = this.voice?.lang || 'pt-BR'
      utter.pitch = pitch
      utter.rate = rate
      utter.volume = 0.9
      synth.speak(utter)
    } catch {
      /* sem voz no dispositivo: a legenda na tela continua */
    }
    return text
  }

  goal(name) {
    return this.say(pick(GOAL_LINES, name), { key: 'goal', rate: 1.05, pitch: 1.1 })
  }

  superShot(name) {
    return this.say(pick(SUPER_LINES, name), { key: 'superchute', rate: 1.18, pitch: 1.15 })
  }
}

export const narrator = new Narrator()
