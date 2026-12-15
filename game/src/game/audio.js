class GameAudio {
  constructor() {
    this.ctx = null
    this.master = null
    this.crowdGain = null
    this.enabled = true
    this.crowdLevel = 0.055
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    try {
      this.ctx = new AC()
      this.master = this.ctx.createGain()
      this.master.gain.value = this.enabled ? 0.75 : 0
      this.master.connect(this.ctx.destination)
      this.startCrowd()
    } catch {
      this.ctx = null
    }
  }

  setEnabled(on) {
    this.enabled = on
    if (this.master) this.master.gain.setTargetAtTime(on ? 0.75 : 0, this.ctx.currentTime, 0.05)
  }

  noiseBuffer(seconds = 2) {
    const len = Math.floor(this.ctx.sampleRate * seconds)
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    return buffer
  }

  startCrowd() {
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer(3)
    src.loop = true
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 620
    const gain = this.ctx.createGain()
    gain.gain.value = this.crowdLevel
    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.master)
    src.start()
    this.crowdGain = gain
    this.crowdFilter = filter

    const lfo = this.ctx.createOscillator()
    lfo.frequency.value = 0.09
    const lfoGain = this.ctx.createGain()
    lfoGain.gain.value = 140
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start()
  }

  setCrowd(level, time = 1.2) {
    if (!this.crowdGain) return
    this.crowdGain.gain.setTargetAtTime(level, this.ctx.currentTime, time / 3)
  }

  tone({ freq = 220, endFreq = freq, type = 'sine', gain = 0.15, attack = 0.005, decay = 0.15, delay = 0 }) {
    if (!this.ctx || !this.enabled) return
    const t = this.ctx.currentTime + delay
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + decay)
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
    osc.connect(g)
    g.connect(this.master)
    osc.start(t)
    osc.stop(t + attack + decay + 0.02)
  }

  burst({ gain = 0.15, decay = 0.18, freq = 1400, type = 'bandpass', delay = 0 }) {
    if (!this.ctx || !this.enabled) return
    const t = this.ctx.currentTime + delay
    const src = this.ctx.createBufferSource()
    src.buffer = this.noiseBuffer(0.5)
    const filter = this.ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.setValueAtTime(freq, t)
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 0.3), t + decay)
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(gain, t)
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay)
    src.connect(filter)
    filter.connect(g)
    g.connect(this.master)
    src.start(t)
    src.stop(t + decay + 0.02)
  }

  kick(power = 0.6) {
    if (!this.ctx || !this.enabled) return
    this.tone({ freq: 150, endFreq: 45, type: 'sine', gain: 0.18 + power * 0.2, decay: 0.13 })
    this.burst({ gain: 0.1 + power * 0.08, decay: 0.05, freq: 2200 })
  }

  whistle() {
    if (!this.ctx || !this.enabled) return
    this.tone({ freq: 2350, endFreq: 2200, type: 'square', gain: 0.05, decay: 0.18 })
    this.tone({ freq: 2900, endFreq: 2750, type: 'square', gain: 0.035, decay: 0.18 })
    this.tone({ freq: 2350, endFreq: 2200, type: 'square', gain: 0.05, decay: 0.18, delay: 0.24 })
    this.tone({ freq: 2900, endFreq: 2750, type: 'square', gain: 0.035, decay: 0.18, delay: 0.24 })
  }

  goal() {
    if (!this.ctx || !this.enabled) return
    this.setCrowd(0.22, 0.4)
    this.burst({ gain: 0.18, decay: 1.6, freq: 900, type: 'lowpass' })
    this.tone({ freq: 180, endFreq: 160, type: 'sawtooth', gain: 0.12, decay: 0.9 })
    this.tone({ freq: 240, endFreq: 220, type: 'sawtooth', gain: 0.09, decay: 0.9 })
    setTimeout(() => this.setCrowd(this.crowdLevel, 4), 1200)
  }

  superShot() {
    if (!this.ctx || !this.enabled) return
    this.tone({ freq: 170, endFreq: 1500, type: 'sawtooth', gain: 0.12, attack: 0.02, decay: 0.4 })
    this.burst({ gain: 0.14, decay: 0.42, freq: 2800, type: 'bandpass' })
    this.tone({ freq: 95, endFreq: 38, type: 'sine', gain: 0.26, decay: 0.34, delay: 0.32 })
    this.burst({ gain: 0.18, decay: 0.3, freq: 900, type: 'lowpass', delay: 0.32 })
  }

  cheer() {
    if (!this.ctx || !this.enabled) return
    this.setCrowd(0.3, 0.35)
    this.burst({ gain: 0.16, decay: 1.8, freq: 1200, type: 'lowpass' })
    this.burst({ gain: 0.07, decay: 1.1, freq: 3200, type: 'bandpass', delay: 0.14 })
    setTimeout(() => this.setCrowd(this.crowdLevel, 5), 1800)
  }

  save() {
    this.burst({ gain: 0.2, decay: 0.14, freq: 700, type: 'lowpass' })
    this.tone({ freq: 90, endFreq: 60, gain: 0.14, decay: 0.1 })
  }

  tackle() {
    this.burst({ gain: 0.16, decay: 0.1, freq: 500, type: 'lowpass' })
  }

  finta() {
    this.burst({ gain: 0.09, decay: 0.18, freq: 3200, type: 'highpass' })
  }

  click() {
    this.tone({ freq: 620, endFreq: 480, type: 'triangle', gain: 0.05, decay: 0.06 })
  }

  net() {
    this.burst({ gain: 0.1, decay: 0.25, freq: 1800, type: 'bandpass' })
  }
}

export const audio = new GameAudio()
