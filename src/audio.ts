// Every sound is drawn with oscillators and filtered noise, so nothing is downloaded and it works offline.
import type { GameEvent } from './events.ts'

export type UiCue =
  | 'tap' | 'tab' | 'open' | 'close' | 'toggle' | 'error' | 'join' | 'start' | 'handoff' | 'yourTurn'
  | 'step' | 'arrive' | 'lose'
export type Cue = GameEvent | UiCue
type Out = { ctx: BaseAudioContext; to: AudioNode }
// Schedules itself at time t and returns how long it lasts, in seconds.
type Voice = (o: Out, t: number) => number
type Shape = { type?: OscillatorType; g?: number; to?: number; a?: number; hold?: number }
type Hiss = { g?: number; kind?: BiquadFilterType; f?: number; to?: number; q?: number }

const [C3, D3, F3, G3, A3, C4, D4, E4, F4, G4, A4, C5, E5, G5, A5, B5, C6, E6, G6] = [
  130.81, 146.83, 174.61, 196, 220, 261.63, 293.66, 329.63, 349.23, 392, 440, 523.25, 659.25, 783.99, 880,
  987.77, 1046.5, 1318.5, 1567.98,
]

function envelope(o: Out, t: number, d: number, g: number, a: number, hold = 0) {
  const amp = o.ctx.createGain()
  // Silent from the start: a source can begin a sample before its envelope does.
  amp.gain.value = 0.0001
  amp.gain.setValueAtTime(0.0001, t)
  amp.gain.exponentialRampToValueAtTime(g, t + Math.min(a, d / 2))
  if (hold) amp.gain.setValueAtTime(g, t + d * hold)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + d)
  amp.connect(o.to)
  return amp
}

function tone(o: Out, t: number, f: number, d: number, { type = 'sine', g = 0.1, to, a = 0.006, hold }: Shape = {}) {
  const osc = o.ctx.createOscillator()
  osc.type = type
  osc.frequency.setValueAtTime(f, t)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + d)
  osc.connect(envelope(o, t, d, g, a, hold))
  osc.start(t)
  osc.stop(t + d + 0.02)
  return d
}

const hiss = new WeakMap<BaseAudioContext, AudioBuffer>()
function noise(o: Out, t: number, d: number, { g = 0.1, kind = 'bandpass', f = 1500, to, q = 1 }: Hiss = {}) {
  let buffer = hiss.get(o.ctx)
  if (!buffer) {
    buffer = o.ctx.createBuffer(1, o.ctx.sampleRate, o.ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let seed = 22222
    for (let i = 0; i < data.length; i++) data[i] = ((seed = (seed * 16807) % 2147483647) / 1073741823.5) - 1
    hiss.set(o.ctx, buffer)
  }
  const source = o.ctx.createBufferSource()
  const filter = o.ctx.createBiquadFilter()
  source.buffer = buffer
  source.loop = true
  filter.type = kind
  filter.Q.value = q
  filter.frequency.setValueAtTime(f, t)
  if (to) filter.frequency.exponentialRampToValueAtTime(to, t + d)
  source.connect(filter).connect(envelope(o, t, d, g, 0.004))
  source.start(t, (t * 7.3) % 0.9)
  source.stop(t + d + 0.02)
  return d
}

// A struck bell: the fundamental plus two quieter, shorter overtones.
function bell(o: Out, t: number, f: number, d = 0.4, g = 0.1) {
  tone(o, t, f, d, { g })
  if (f * 2.76 < 12000) tone(o, t, f * 2.76, d * 0.55, { g: g * 0.3 })
  if (f * 5.4 < 12000) tone(o, t, f * 5.4, d * 0.3, { g: g * 0.12 })
  return d
}
const thud = (o: Out, t: number, g = 0.2, f = 150) => {
  tone(o, t, f, 0.09, { to: f / 2, g })
  return noise(o, t, 0.05, { kind: 'lowpass', f: 500, g: g * 0.5 })
}
const tick = (o: Out, t: number, g = 0.05, f = 3500) => noise(o, t, 0.018, { kind: 'highpass', f, g })
const coin = (o: Out, t: number, g = 0.09) => {
  tone(o, t, B5, 0.07, { type: 'triangle', g })
  return 0.06 + tone(o, t + 0.06, E6, 0.3, { type: 'triangle', g })
}
// Notes one after another: [seconds after the start, frequency, length].
const notes = (o: Out, t: number, list: [number, number, number][], shape: Shape = {}) =>
  Math.max(...list.map(([at, f, d]) => at + tone(o, t + at, f, d, shape)))
const bells = (o: Out, t: number, list: [number, number, number][], g = 0.09) =>
  Math.max(...list.map(([at, f, d]) => at + bell(o, t + at, f, d, g)))

const voices: Record<Cue, Voice> = {
  // Screen controls stay quiet and short.
  tap: (o, t) => tone(o, t, 660, 0.05, { to: 880, g: 0.045 }),
  tab: (o, t) => tone(o, t, 520, 0.045, { type: 'triangle', g: 0.04 }),
  open: (o, t) => {
    noise(o, t, 0.12, { f: 700, to: 2600, g: 0.03 })
    return tone(o, t, A4, 0.11, { to: E5, g: 0.035 })
  },
  close: (o, t) => tone(o, t, E5, 0.1, { to: A4, g: 0.035 }),
  toggle: (o, t) => notes(o, t, [[0, 700, 0.035], [0.045, 1050, 0.06]], { g: 0.05 }),
  error: (o, t) => notes(o, t, [[0, G3, 0.13], [0.13, D3, 0.2]], { type: 'triangle', g: 0.13 }),
  join: (o, t) => tone(o, t, 320, 0.09, { to: 900, g: 0.11 }),
  start: (o, t) => {
    for (let i = 0; i < 7; i++) tick(o, t + i * 0.035, 0.05, 2600)
    return bells(o, t + 0.28, [[0, C5, 0.35], [0.07, E5, 0.35], [0.14, G5, 0.55]], 0.07)
  },
  handoff: (o, t) => bells(o, t, [[0, G4, 0.25], [0.13, C5, 0.45]], 0.09),
  yourTurn: (o, t) => bells(o, t, [[0, G5, 0.25], [0.14, C6, 0.55]], 0.11),
  step: (o, t) => {
    tick(o, t, 0.02, 2000)
    return tone(o, t, 980, 0.035, { to: 700, g: 0.05 })
  },
  arrive: (o, t) => thud(o, t, 0.11, 220),
  lose: (o, t) => notes(o, t, [[0, A4, 0.24], [0.22, F4, 0.24], [0.44, D4, 0.5]], { type: 'triangle', g: 0.1 }),

  // Rolling and what a payday brings.
  rolled: (o, t) => {
    const hits = [0, 0.035, 0.075, 0.105, 0.15, 0.19]
    for (const [i, at] of hits.entries()) noise(o, t + at, 0.024, { f: 2200 + (i % 3) * 500, q: 1.4, g: 0.13 + (i % 2) * 0.06 })
    thud(o, t + 0.2, 0.1, 190)
    return 0.23 + thud(o, t + 0.23, 0.08, 170)
  },
  payday: (o, t) => {
    thud(o, t, 0.07, 170)
    coin(o, t + 0.04)
    return 0.16 + coin(o, t + 0.16, 0.06)
  },
  riskHit: (o, t) => {
    notes(o, t, [[0, E5, 0.13], [0.12, C5, 0.13], [0.24, A4, 0.22]], { type: 'triangle', g: 0.1 })
    return 0.4 + thud(o, t + 0.4, 0.12)
  },
  riskMissed: (o, t) => bells(o, t, [[0, A5, 0.2], [0.1, C6, 0.35]], 0.07),
  opened: (o, t) => bells(o, t, [[0, C5, 0.25], [0.07, E5, 0.25], [0.14, G5, 0.45]], 0.09),
  closed: (o, t) => tone(o, t, G4, 0.45, { type: 'triangle', to: C3, g: 0.1 }),
  shortfall: (o, t) => notes(o, t, [[0, 740, 0.09], [0.14, 740, 0.09], [0.28, 587, 0.16]], { type: 'triangle', g: 0.11 }),

  // Rat Race spaces.
  deal: (o, t) => {
    noise(o, t, 0.09, { f: 1200, to: 4200, g: 0.09 })
    return tone(o, t + 0.04, E5, 0.1, { g: 0.07 })
  },
  bill: (o, t) => {
    noise(o, t, 0.08, { f: 2600, to: 900, g: 0.05 })
    return tone(o, t, C5, 0.22, { type: 'triangle', to: C4, g: 0.1 })
  },
  baby: (o, t) => bells(o, t, [[0, E5, 0.3], [0.2, E5, 0.3], [0.4, G5, 0.7]], 0.08),
  fullHouse: (o, t) => bells(o, t, [[0, G5, 0.25], [0.16, E5, 0.4]], 0.07),
  downsized: (o, t) =>
    notes(o, t, [[0, 233.08, 0.24], [0.23, A3, 0.24], [0.46, 207.65, 0.6]], { type: 'triangle', g: 0.13, a: 0.03, hold: 0.6 }),
  charity: (o, t) => bells(o, t, [[0, C5, 0.5], [0.08, E5, 0.5], [0.16, G5, 0.5], [0.24, C6, 0.8]], 0.08),
  // Market cards.
  buyer: (o, t) => bells(o, t, [[0, E5, 0.5], [0.28, C5, 0.8]], 0.11),
  risk: (o, t) => notes(o, t, [[0, G4, 0.15], [0.16, 311.13, 0.3]], { type: 'triangle', g: 0.13 }),
  repair: (o, t) => {
    for (const at of [0, 0.16, 0.32]) {
      noise(o, t + at, 0.03, { f: 900, q: 2, g: 0.12 })
      tone(o, t + at, 300, 0.045, { to: 200, g: 0.1 })
    }
    return 0.37
  },
  storm: (o, t) => {
    noise(o, t, 0.05, { kind: 'highpass', f: 1800, g: 0.05 })
    return noise(o, t + 0.02, 1, { kind: 'lowpass', f: 320, to: 90, g: 1 })
  },
  buyout: (o, t) => {
    thud(o, t, 0.08)
    coin(o, t + 0.05)
    return 0.2 + coin(o, t + 0.2)
  },
  boom: (o, t) => {
    notes(o, t, [[0, C5, 0.08], [0.06, E5, 0.08], [0.12, G5, 0.08], [0.18, C6, 0.12]], { type: 'triangle', g: 0.08 })
    return 0.28 + bell(o, t + 0.28, E6, 0.4, 0.07)
  },
  growth: (o, t) => {
    notes(o, t, [[0, E5, 0.08], [0.07, G5, 0.08], [0.14, B5, 0.12]], { type: 'triangle', g: 0.08 })
    return 0.2 + coin(o, t + 0.2)
  },
  // Share cards.
  shares: (o, t) => bells(o, t, [[0, E6, 0.22], [0.14, E6, 0.22], [0.28, E6, 0.4]], 0.09),
  gold: (o, t) => bells(o, t, [[0, 2093, 0.6], [0.06, 2637, 0.6], [0.12, 3136, 0.6], [0.18, 4186, 0.8]], 0.045),
  split: (o, t) => {
    tone(o, t, A5, 0.2, { to: E6, g: 0.06 })
    return tone(o, t, A5, 0.2, { to: 587.33, g: 0.06 })
  },
  settled: (o, t) => {
    thud(o, t, 0.12)
    return 0.05 + bell(o, t + 0.05, B5, 0.3, 0.07)
  },
  // Harbor Club spaces.
  port: (o, t) => {
    tone(o, t, D3, 0.55, { type: 'triangle', g: 0.14, a: 0.08, hold: 0.7 })
    return tone(o, t, 185, 0.55, { type: 'triangle', g: 0.09, a: 0.08, hold: 0.7 })
  },
  venture: (o, t) => {
    noise(o, t, 0.12, { f: 900, to: 3600, g: 0.05 })
    return notes(o, t + 0.03, [[0, C3, 0.4], [0.1, G3, 0.35], [0.2, C4, 0.4]], { type: 'triangle', g: 0.1, a: 0.02 })
  },
  owned: (o, t) => {
    noise(o, t, 0.1, { f: 1500, to: 3000, g: 0.03 })
    return bell(o, t, C6, 0.3, 0.06)
  },
  taken: (o, t) => tone(o, t, G3, 0.16, { type: 'triangle', to: D3, g: 0.13 }),
  audit: (o, t) => {
    for (let i = 0; i < 4; i++) tick(o, t + i * 0.05, 0.06, 4000)
    return 0.22 + notes(o, t + 0.22, [[0, E4, 0.14], [0.13, C4, 0.3]], { type: 'triangle', g: 0.11 })
  },
  lawsuit: (o, t) => {
    for (const at of [0, 0.22]) {
      thud(o, t + at, 0.26, 150)
      noise(o, t + at, 0.02, { f: 1200, q: 2, g: 0.1 })
    }
    return 0.34
  },
  divorce: (o, t) => {
    noise(o, t, 0.26, { f: 3200, to: 500, q: 2, g: 0.08 })
    return 0.28 + notes(o, t + 0.28, [[0, E4, 0.2], [0.2, C4, 0.45]], { type: 'triangle', g: 0.1 })
  },
  marker: (o, t) => {
    tick(o, t, 0.06, 1800)
    return notes(o, t + 0.02, [[0, A5, 0.07], [0.07, 1174.66, 0.16]], { type: 'triangle', g: 0.07 })
  },
  // Turning over a deal card, then one sound for each kind of deal.
  drew: (o, t) => {
    noise(o, t, 0.06, { f: 1800, to: 3600, g: 0.1 })
    return 0.06 + tick(o, t + 0.06, 0.07, 2400)
  },
  property: (o, t) => {
    const jingle = [3136, 3951, 2794, 4186, 3520]
    for (const [i, f] of jingle.entries()) tone(o, t + i * 0.055 + (i % 2) * 0.012, f, 0.09, { g: 0.07 })
    return 0.33
  },
  business: (o, t) => bells(o, t, [[0, 1760, 0.45], [0.07, 2217.46, 0.45], [0.2, 1760, 0.3], [0.27, 2217.46, 0.35]], 0.05),
  land: (o, t) => {
    noise(o, t, 0.65, { f: 500, to: 1100, q: 0.7, g: 0.16 })
    tone(o, t + 0.25, 2400, 0.06, { to: 3300, g: 0.06 })
    return 0.36 + tone(o, t + 0.36, 2600, 0.07, { to: 3500, g: 0.06 }) + 0.2
  },
  startup: (o, t) => notes(o, t, [[0, A5, 0.05], [0.07, 1174.66, 0.05], [0.14, G6, 0.09]], { type: 'triangle', g: 0.07 }),
  deposit: (o, t) => {
    thud(o, t, 0.2, 120)
    tick(o, t + 0.1, 0.07, 2500)
    return 0.12 + bell(o, t + 0.12, G5, 0.25, 0.05)
  },
  fixer: (o, t) => {
    for (const at of [0, 0.15]) {
      noise(o, t + at, 0.03, { f: 900, q: 2, g: 0.12 })
      tone(o, t + at, 300, 0.045, { to: 200, g: 0.1 })
    }
    return 0.15 + noise(o, t + 0.26, 0.14, { f: 1800, to: 2600, q: 3, g: 0.04 }) + 0.11
  },
  partner: (o, t) => {
    thud(o, t, 0.1, 200)
    thud(o, t + 0.09, 0.08, 180)
    return 0.14 + bell(o, t + 0.14, E5, 0.35, 0.07)
  },
  // Decisions about money.
  bought: (o, t) => {
    noise(o, t, 0.045, { f: 800, q: 1.5, g: 0.12 })
    thud(o, t, 0.1)
    return 0.05 + bells(o, t + 0.05, [[0, B5, 0.09], [0.07, E6, 0.45], [0.07, G6, 0.4]], 0.08)
  },
  failed: (o, t) => notes(o, t, [[0, 123.47, 0.16], [0.15, 98, 0.26]], { type: 'triangle', g: 0.16, a: 0.01 }),
  sold: (o, t) => {
    const fall = [2637, 2349, 2093, 2637]
    for (const [i, f] of fall.entries()) tone(o, t + i * 0.05, f, 0.07, { g: 0.08 })
    return 0.22 + coin(o, t + 0.22, 0.12)
  },
  tradeBuy: (o, t) => notes(o, t, [[0, 660, 0.055], [0.06, 990, 0.1]], { type: 'triangle', g: 0.07 }),
  tradeSell: (o, t) => notes(o, t, [[0, 990, 0.055], [0.06, 660, 0.1]], { type: 'triangle', g: 0.07 }),
  contract: (o, t) => {
    noise(o, t, 0.09, { f: 2500, g: 0.05 })
    return 0.1 + thud(o, t + 0.1, 0.2, 140)
  },
  borrowed: (o, t) => {
    thud(o, t, 0.2, 140)
    return 0.08 + noise(o, t + 0.08, 0.16, { f: 800, to: 2600, g: 0.05 })
  },
  repaid: (o, t) => {
    tick(o, t, 0.05)
    return bells(o, t + 0.03, [[0, G5, 0.2], [0.1, C6, 0.4]], 0.08)
  },
  financed: (o, t) => {
    noise(o, t, 0.12, { f: 3200, to: 1200, g: 0.1 })
    return 0.13 + tone(o, t + 0.13, E6, 0.07, { g: 0.06 })
  },
  donated: (o, t) => {
    for (const [i, at] of [0, 0.09, 0.15, 0.19].entries()) tone(o, t + at, 1800, 0.035, { to: 1300, g: 0.07 / (i + 1) })
    return 0.22 + bell(o, t + 0.22, C6, 0.45, 0.07)
  },
  protected: (o, t) => {
    tone(o, t, A4, 0.16, { to: A5, g: 0.08 })
    return 0.14 + bell(o, t + 0.14, E6, 0.4, 0.06)
  },
  // Negotiating.
  raised: (o, t) => notes(o, t, [[0, G5, 0.09], [0.09, C6, 0.18]], { type: 'triangle', g: 0.09 }),
  withdrawn: (o, t) => {
    thud(o, t, 0.16)
    return 0.07 + notes(o, t + 0.07, [[0, C5, 0.12], [0.12, G4, 0.22]], { type: 'triangle', g: 0.08 })
  },
  offered: (o, t) => {
    noise(o, t, 0.15, { f: 500, to: 3000, g: 0.05 })
    return 0.1 + bell(o, t + 0.1, A5, 0.3, 0.07)
  },
  countered: (o, t) => bells(o, t, [[0, E5, 0.15], [0.12, G5, 0.3]], 0.08),
  // Milestones and endings.
  entered: (o, t) => {
    tone(o, t, D3, 0.5, { type: 'triangle', g: 0.13, a: 0.08, hold: 0.7 })
    notes(o, t + 0.42, [[0, C4, 0.14], [0.12, E4, 0.14], [0.24, G4, 0.14], [0.36, C5, 0.5]], { type: 'triangle', g: 0.11, a: 0.01 })
    return 0.78 + bells(o, t + 0.78, [[0, E5, 0.6], [0, G5, 0.6], [0.05, C6, 0.8]], 0.06)
  },
  funded: (o, t) => bells(o, t, [[0, C5, 0.2], [0.05, E5, 0.2], [0.1, G5, 0.2], [0.15, C6, 0.3], [0.2, E6, 0.4], [0.25, G6, 0.6]], 0.06),
  bankrupt: (o, t) => {
    thud(o, t, 0.24, 150)
    return 0.12 + notes(o, t + 0.12, [[0, A4, 0.18], [0.16, F4, 0.18], [0.32, D4, 0.18], [0.48, 233.08, 0.5]], { type: 'triangle', g: 0.1 })
  },
  retired: (o, t) => {
    for (const f of [D3, F3, A3]) tone(o, t, f, 1, { type: 'triangle', g: 0.07, a: 0.12, hold: 0.5 })
    return 1
  },
  won: (o, t) => {
    notes(o, t, [[0, C5, 0.13], [0.12, E5, 0.13], [0.24, G5, 0.13], [0.36, C6, 0.22]], { type: 'triangle', g: 0.11, a: 0.01 })
    for (const f of [C5, E5, G5, C6]) tone(o, t + 0.6, f, 1, { type: 'triangle', g: 0.06, a: 0.02, hold: 0.45 })
    return 0.6 + bells(o, t + 0.6, [[0, E6, 0.5], [0.12, G6, 0.5], [0.24, 2093, 0.8]], 0.05)
  },
  // The turn moves on.
  passed: (o, t) => tone(o, t, 520, 0.08, { to: 390, g: 0.045 }),
  timeout: (o, t) => {
    for (const [i, at] of [0, 0.16].entries()) {
      tick(o, t + at, 0.06, 3000)
      tone(o, t + at, i ? 900 : 1200, 0.025, { g: 0.06 })
    }
    return 0.2
  },
  skipped: (o, t) => tone(o, t, 300, 0.12, { to: 240, g: 0.06 }),
  news: (o, t) => notes(o, t, [[0, 1000, 0.04], [0.07, 1000, 0.04], [0.14, 1000, 0.1]], { g: 0.05 }),
}
export const cueNames = Object.keys(voices) as Cue[]

// The pawn and the step sounds keep the same time.
export function moveTiming(roll: number) {
  return { first: 0.22, each: Math.min(0.105, 0.76 / roll) }
}
type Move = { events: readonly GameEvent[]; steps?: number; still?: boolean; lost?: boolean; then?: UiCue }
// One move: dice, the pawn's steps and the landing, then each thing that happened in turn.
export function schedule(o: Out, start: number, { events, steps = 0, still, lost, then }: Move) {
  let t = start
  for (const event of events) {
    if (event === 'rolled') {
      voices.rolled(o, t)
      const { first, each } = moveTiming(steps || 1)
      t += first
      if (!still) for (let i = 0; i < steps; i++) voices.step(o, t + i * each)
      if (!still) t += Math.max(0, steps - 1) * each
      voices.arrive(o, t)
      t += 0.14
    } else {
      const length = voices[event === 'won' && lost ? 'lose' : event](o, t)
      // Let the tail of one sound run under the start of the next.
      t += Math.min(Math.max(length * 0.7, 0.09), 0.5)
    }
  }
  if (then) t += voices[then](o, t + 0.05)
  return t - start
}
export const render = (o: Out, cue: Cue, t = 0) => voices[cue](o, t)
// Sounds are drawn quietly and mixed up here, with a limiter behind for the loudest moments.
export const volume = 2.4

const key = 'bay.sound.v1'
function preference(name: string, fallback: number) {
  try {
    const value = Number(localStorage.getItem(`bay.${name}`) ?? fallback)
    if (Number.isFinite(value)) return Math.min(100, Math.max(0, value))
  } catch { /* Use defaults without web storage. */ }
  return fallback
}
const settings = {
  level: preference('level', 100),
  music: preference('music', 0) === 1,
  vibration: preference('vibration', 0) === 1,
}
let on = (() => {
  try {
    return localStorage.getItem(key) !== 'off'
  } catch {
    return true
  }
})()
let ctx: AudioContext | undefined
let master: GainNode | undefined
let batch: GainNode | undefined
let waking: Promise<void> | undefined
let accompaniment: GainNode | undefined
let phraseTimer: number | undefined

// A quiet eight-bar loop, separate from the bus replaced on each game move.
function music() {
  if (!settings.music || !on || document.hidden || !settings.level) {
    clearInterval(phraseTimer)
    accompaniment?.gain.setTargetAtTime(0, ctx?.currentTime ?? 0, 0.03)
    accompaniment = undefined
    return
  }
  if (accompaniment || !ctx || !master) return
  accompaniment = ctx.createGain()
  accompaniment.connect(master)
  const out = { ctx, to: accompaniment }
  let bar = 0
  const playBar = () => {
    const t = out.ctx.currentTime + 0.03
    const [bass, high] = [[C3, E5], [G3, D4], [A3, C5], [F3, A4],
      [C3, G4], [D3, F4], [F3, C5], [G3, G4]][bar++ % 8]
    tone(out, t, bass, 3, { g: 0.026, a: 0.25, hold: 0.3 })
    tone(out, t + 0.75, bass * 1.5, 2, { g: 0.015, a: 0.2 })
    bell(out, t + 1.5, high, 1.6, 0.012)
  }
  playBar()
  phraseTimer = window.setInterval(playBar, 3000)
}

function output(volume: number, replace: boolean) {
  if (!ctx || !master) return
  const bus = ctx.createGain()
  bus.gain.value = volume
  bus.connect(master)
  if (replace) {
    // A new move cuts off what is left of the last one, so fast turns never pile up.
    batch?.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
    batch = bus
  }
  return { ctx, to: bus }
}
// Play now. A sound worth waiting for also plays once the tap that woke the speaker has taken effect.
function whenAwake(play: () => void, wait: boolean) {
  if (!on || !ctx || document.hidden) return
  // A context can report running a moment before its clock starts.
  if (ctx.state === 'running' && (wait || ctx.currentTime > 0)) play()
  else if (wait) void waking?.then(() => on && ctx?.state === 'running' && play())
}

export const sound = {
  settings,
  configure<K extends keyof typeof settings>(name: K, value: typeof settings[K]) {
    settings[name] = value
    try { localStorage.setItem(`bay.${name}`, String(Number(value))) } catch { /* This visit only. */ }
    if (master && ctx) master.gain.setTargetAtTime(on ? volume * settings.level / 100 : 0, ctx.currentTime, 0.015)
    music()
  },
  get on() {
    return on
  },
  set(next: boolean) {
    on = next
    try {
      localStorage.setItem(key, next ? 'on' : 'off')
    } catch {
      // Private browsing: the choice lasts for this visit.
    }
    if (!next) batch?.gain.setTargetAtTime(0, ctx?.currentTime ?? 0, 0.02)
    if (master && ctx) master.gain.setTargetAtTime(on ? volume * settings.level / 100 : 0, ctx.currentTime, 0.015)
    music()
  },
  // Browsers only allow sound after a tap or key press.
  unlock() {
    if (!on || typeof AudioContext === 'undefined') return
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createGain()
      master.gain.value = volume * settings.level / 100
      master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
      document.addEventListener('visibilitychange', music)
      music()
    }
    if (ctx.state !== 'running') waking = ctx.resume().catch(() => {})
  },
  // The first tap of a visit wakes the speaker. Its own click is skipped rather than played late.
  cue(cue: Cue, wait = false) {
    whenAwake(() => {
      const o = output(1, false)
      if (o) voices[cue](o, o.ctx.currentTime + 0.01)
    }, wait)
  },
  sequence(moves: (Move & { own: boolean })[]) {
    if (settings.vibration && !document.hidden && moves.some(m => m.own &&
      m.events.some(e => ['rolled', 'bought', 'sold', 'won'].includes(e)))) navigator.vibrate?.(28)
    whenAwake(() => {
      const o = output(1, true)
      if (!o) return
      let at = o.ctx.currentTime + 0.02
      for (const move of moves) {
        const gain = o.ctx.createGain()
        gain.gain.value = move.own ? 1 : 0.5
        gain.connect(o.to)
        at += schedule({ ctx: o.ctx, to: gain }, at, move) + 0.08
      }
    }, true)
  },
}
