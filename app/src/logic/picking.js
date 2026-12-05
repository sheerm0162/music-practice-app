// Picking + strumming practice (#127). The patterns are played with our own string sound (sound.js),
// planned ahead on the sound clock like the metronome, so they stay on time.
import { audio, noteHz, pluck } from './sound.js'

const OPEN = [40, 45, 50, 55, 59, 64] // low E → high e
// String numbers as guitarists say them: 6 = low E … 1 = high e. In the shape arrays index 0 = string 6.
const idx = (stringNo) => 6 - stringNo

// Picking patterns, easy → hard. One step = one note length (sub steps per beat).
// 'B' = the chord's bass string (thumb), 'B2' = the other bass string, 3 / 2 / 1 = strings G, B, e (fingers i, m, a).
export const PICKING = [
  { id: 'pinch', level: 'Easy', name: 'Bass + pinch', sub: 1, beats: 4,
    tip: 'Thumb plays the bass, then 3 fingers pluck strings 3-2-1 together.',
    steps: [['B'], [3, 2, 1], ['B'], [3, 2, 1]] },
  { id: 'arp', level: 'Easy', name: 'Arpeggio up', sub: 2, beats: 4,
    tip: 'One string at a time: bass, 3, 2, 1. Let every string ring.',
    steps: [['B'], [3], [2], [1], ['B'], [3], [2], [1]] },
  { id: 'updown', level: 'Medium', name: 'Up and down (waltz)', sub: 2, beats: 3,
    tip: 'Bass, 3, 2, 1, 2, 3 – counts in 3. Great for slow songs.', say: 'BOOM-ta-ta-ta-ta-ta',
    steps: [['B'], [3], [2], [1], [2], [3]] },
  { id: 'folk', level: 'Medium', name: 'Folk pattern', sub: 2, beats: 4,
    tip: 'Bass, 3, 2, 3, 1, 3, 2, 3 – string 3 comes back between the others.', say: 'BOOM-ti-ta-ti TOP-ti-ta-ti',
    steps: [['B'], [3], [2], [3], [1], [3], [2], [3]] },
  { id: 'alt', level: 'Hard', name: 'Alternating bass', sub: 2, beats: 4,
    tip: 'Thumb on every beat, switching between 2 bass strings. Fingers in between.', say: 'BOOM-ta BOM-ta BOOM-ta BOM-ta',
    steps: [['B'], [2], ['B2'], [1], ['B'], [2], ['B2'], [1]] },
  { id: 'travis', level: 'Hard', name: 'Travis picking', sub: 2, beats: 4,
    tip: 'Starts with a pinch (bass + string 1 together). The thumb never stops.', say: 'PINCH-ta BOM-ta BOOM-ta BOM-ta',
    steps: [['B', 1], [3], ['B2'], [2], ['B'], [3], ['B2'], [2]] },
]

// Strumming patterns: D = down, U = up, null = no strum (the hand still moves).
export const STRUMMING = [
  { id: 'downs', level: 'Easy', name: 'All downs', sub: 1, beats: 4, tip: 'One down strum on every beat.', steps: ['D', 'D', 'D', 'D'] },
  { id: 'du', level: 'Easy', name: 'Down-up', sub: 2, beats: 4, tip: 'Down on the beat, up in between. Keep the hand moving.', steps: ['D', 'U', 'D', 'U', 'D', 'U', 'D', 'U'] },
  { id: 'pop', level: 'Medium', name: 'Pop strum', sub: 2, beats: 4, tip: 'Down, down-up, up-down-up. In thousands of songs.', say: 'DOWN, down-UP, (miss) UP-down-UP', steps: ['D', null, 'D', 'U', null, 'U', 'D', 'U'] },
  { id: 'offbeat', level: 'Medium', name: 'Off-beat (reggae)', sub: 2, beats: 4, tip: 'Only the "and" between beats – short up strums.', say: '(1) CHK (2) CHK (3) CHK (4) CHK', steps: [null, 'U', null, 'U', null, 'U', null, 'U'] },
  { id: 'waltz', level: 'Medium', name: 'Waltz', sub: 1, beats: 3, accent: true, tip: 'Counts in 3: a strong down, then 2 light ones.', say: 'ONE two three, ONE two three', steps: ['D', 'D', 'D'] },
]

export const FINGER = { B: 'p', B2: 'p', 3: 'i', 2: 'm', 1: 'a' } // thumb, index, middle, ring

// The bass strings of a shape: the lowest string we play, and the one to switch to (alternating bass).
export function bassStrings(shape) {
  const played = (no) => shape.frets[idx(no)] >= 0
  const low = [6, 5, 4].find(played) || 4
  const alt = (low === 4 ? [5, 3] : [4, 5, 3]).find((no) => no !== low && played(no)) || low
  return { B: low, B2: alt }
}

// One step → the string numbers to play (for this chord)
export function stepStrings(step, shape) {
  const bass = bassStrings(shape)
  return step.map((s) => (typeof s === 'number' ? s : bass[s])).filter((no) => shape.frets[idx(no)] >= 0)
}

function noteOf(shape, stringNo) {
  const f = shape.frets[idx(stringNo)]
  return OPEN[idx(stringNo)] + (f === 0 ? 0 : f + shape.baseFret - 1)
}

// A fixed 'random' per note, so a pattern sounds the same every time (#130)
function seeded(seed) {
  let x = seed * 9301 + 49297
  return () => ((x = (x * 9301 + 49297) % 233280) / 233280)
}

const cache = new Map() // one plucked sound per note (making it takes a moment)
function buffer(ctx, midi, seconds) {
  const key = midi + '|' + seconds
  if (!cache.has(key)) {
    const samples = pluck(noteHz(midi), ctx.sampleRate, seconds, seeded(midi)) // the same note always sounds the same
    const b = ctx.createBuffer(1, samples.length, ctx.sampleRate)
    b.copyToChannel(samples, 0)
    cache.set(key, b)
  }
  return cache.get(key)
}

// Play a pattern on a chord, in a loop. onStep(n) when step n is heard (for the lights).
// (#276) shapes = a list of chords, one bar each, looping (Play along: the song's chords in order); else one shape.
export function startPattern({ kind, pattern, shape, shapes = null, bpm, click = true, onStep }) {
  const list = shapes?.length ? shapes : [shape]
  const shapeAt = (i) => list[Math.floor(i / pattern.steps.length) % list.length]
  const ctx = audio()
  if (!ctx) return null
  const out = ctx.createGain()
  out.gain.value = 0.32
  // A limiter that only catches peaks (a normal compressor made every round sound a bit different – Sheer, #130)
  const limit = ctx.createDynamicsCompressor()
  limit.threshold.value = -3
  limit.ratio.value = 20
  out.connect(limit).connect(ctx.destination)
  let speed = bpm
  let n = 0
  const timers = new Set()
  const sources = []
  const ringing = {} // the sound on each string – a new note on that string stops the old one, like a real guitar

  // Make all the sounds BEFORE starting, so the first round isn't late (making a sound takes a moment)
  const seconds = kind === 'strum' ? 1.4 : 2.2
  for (const sh of list) for (const no of [1, 2, 3, 4, 5, 6]) if (sh.frets[idx(no)] >= 0) buffer(ctx, noteOf(sh, no), seconds)
  let next = ctx.currentTime + 0.15

  function note(no, time, gain = 1, shape = list[0]) {
    const prev = ringing[no]
    if (prev) prev.g.gain.setTargetAtTime(0, time, 0.012) // damp the string's last note
    const src = ctx.createBufferSource()
    src.buffer = buffer(ctx, noteOf(shape, no), seconds)
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, time)
    src.connect(g).connect(out)
    src.start(time)
    ringing[no] = { src, g }
    sources.push(src)
    if (sources.length > 60) sources.shift()
  }
  function tick(time, strong) {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.frequency.value = strong ? 1600 : 1000
    env.gain.setValueAtTime(0.0001, time)
    env.gain.exponentialRampToValueAtTime(strong ? 0.35 : 0.2, time + 0.002)
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.04)
    osc.connect(env).connect(out)
    osc.start(time)
    osc.stop(time + 0.05)
  }
  function play(step, time, i) {
    const shape = shapeAt(i)
    const first = i % (pattern.beats * pattern.sub) === 0 // beat 1 of the bar
    const accent = first ? 1 : pattern.accent ? 0.55 : 0.82 // waltz: ONE two three
    if (kind === 'strum') {
      if (!step) return
      const strings = [6, 5, 4, 3, 2, 1].filter((no) => shape.frets[idx(no)] >= 0)
      const order = step === 'D' ? strings : strings.slice(-4).reverse() // up strums hit the high strings
      order.forEach((no, k) => note(no, time + k * 0.012, (step === 'D' ? 0.6 : 0.42) * accent, shape))
    } else {
      for (const no of stepStrings(step, shape)) note(no, time, (no >= 4 ? 0.9 : 0.75) * (first ? 1 : 0.9), shape)
    }
  }

  const loop = setInterval(() => {
    while (next < ctx.currentTime + 0.12) {
      const i = n
      const step = pattern.steps[i % pattern.steps.length]
      play(step, next, i)
      if (click && i % pattern.sub === 0) tick(next, (i / pattern.sub) % pattern.beats === 0)
      const t = setTimeout(() => { timers.delete(t); onStep(i) }, Math.max(0, (next - ctx.currentTime) * 1000))
      timers.add(t)
      next += 60 / speed / pattern.sub
      n++
    }
  }, 25)

  return {
    setBpm(b) { speed = b },
    stop() {
      clearInterval(loop)
      timers.forEach(clearTimeout)
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.03)
      sources.forEach((s) => { try { s.stop(ctx.currentTime + 0.2) } catch { /* already stopped */ } })
    },
  }
}
