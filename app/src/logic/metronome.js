// Metronome (#114). The clicks are planned a little ahead on the sound clock, so they stay on time
// even when the screen is busy. onBeat(n) runs when beat n (0, 1, 2…) is heard – for the lights.
import { audio } from './sound.js'

export const MIN_BPM = 40
export const MAX_BPM = 200
const AHEAD = 0.12 // seconds planned ahead
const TICK = 25 // ms between checks

export function startMetronome({ bpm, beats, onBeat }) {
  const ctx = audio()
  if (!ctx) return null
  const out = ctx.createGain()
  out.gain.value = 0.6
  out.connect(ctx.destination)
  let speed = bpm
  let n = 0
  let next = ctx.currentTime + 0.08
  const timers = new Set()
  function click(time, strong) {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.frequency.value = strong ? 1600 : 1000 // the first beat is higher
    env.gain.setValueAtTime(0.0001, time)
    env.gain.exponentialRampToValueAtTime(strong ? 1 : 0.6, time + 0.002)
    env.gain.exponentialRampToValueAtTime(0.0001, time + 0.05)
    osc.connect(env).connect(out)
    osc.start(time)
    osc.stop(time + 0.06)
  }
  const loop = setInterval(() => {
    while (next < ctx.currentTime + AHEAD) {
      const beat = n
      click(next, beat % beats.current === 0)
      const t = setTimeout(() => { timers.delete(t); onBeat(beat) }, Math.max(0, (next - ctx.currentTime) * 1000))
      timers.add(t)
      next += 60 / speed
      n++
    }
  }, TICK)
  return {
    setBpm(b) { speed = b },
    stop() {
      clearInterval(loop)
      timers.forEach(clearTimeout)
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.01)
    },
  }
}

// "Tap" button: the speed of the last taps
export function tapTempo(taps) {
  const gaps = taps.slice(1).map((t, i) => t - taps[i]).filter((g) => g > 250 && g < 2000)
  if (gaps.length === 0) return null
  const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length
  return Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(60000 / avg)))
}
