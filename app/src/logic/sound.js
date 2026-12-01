// How a chord sounds (#77). No sound files: we make each string ourselves
// (Karplus-Strong = a short noise that repeats and gets softer, like a real string).
const OPEN = [40, 45, 50, 55, 59, 64] // the open strings, low E → high e (MIDI note numbers)

// The notes of one shape, low → high. Muted strings (-1) make no sound.
export function shapeNotes(shape) {
  return shape.frets
    .map((f, s) => (f < 0 ? null : OPEN[s] + (f === 0 ? 0 : f + shape.baseFret - 1)))
    .filter((n) => n !== null)
}

export const noteHz = (midi) => 440 * 2 ** ((midi - 69) / 12)

// One plucked string → sound samples
export function pluck(hz, rate, seconds = 3.5, rand = Math.random) {
  const out = new Float32Array(Math.floor(rate * seconds))
  const period = rate / hz - 0.5 // the averaging below adds half a sample
  const size = Math.floor(period - 0.1)
  const frac = period - size // the rest of the period, so the string is in tune
  const c = (1 - frac) / (1 + frac)
  const ring = new Float32Array(size)
  let last = 0
  for (let i = 0; i < size; i++) ring[i] = last = 0.5 * (rand() * 2 - 1) + 0.5 * last // softer noise = warmer
  const keep = Math.min(0.9985, 0.001 ** (1 / (hz * 6))) // rings like a real string
  let prev = 0, inPrev = 0, outPrev = 0
  for (let i = 0; i < out.length; i++) {
    const x = ring[i % size]
    out[i] = x
    const avg = keep * 0.5 * (x + prev)
    prev = x
    const tuned = c * avg + inPrev - c * outPrev
    inPrev = avg
    outPrev = tuned
    ring[i % size] = tuned
  }
  const fade = Math.floor(rate * 0.3) // no click at the end
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade
  return out
}

let ctx = null

// The one sound engine of the app (also used by the metronome, #114)
export function audio() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (navigator.audioSession) navigator.audioSession.type = 'playback' // iPhone: also in silent mode (newer iOS)
  // (#207) iPhone: after the app was paused, a call or another app's sound, the engine can be "interrupted" (or closed)
  // and resume() does nothing – every tap was silent. Then we start a new one, inside this tap.
  if (ctx && (ctx.state === 'interrupted' || ctx.state === 'closed')) { try { ctx.close() } catch { /* already closed */ } ctx = null; playing = null }
  ctx ||= new Ctx()
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
  return ctx
}
// (#207) Back to the app with a sleeping engine → drop it; the next tap makes a fresh one
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => {
  if (!document.hidden && ctx && ctx.state !== 'running') { try { ctx.close() } catch { /* fine */ } ctx = null; playing = null }
})
let playing = null // a new chord stops the old one

export function playShape(shape, gap = 0.035) {
  if (!audio()) return 0 // no waiting: phones want the sound to start inside the tap
  stopSound()
  const out = ctx.createGain()
  out.gain.value = 0.35
  const limit = ctx.createDynamicsCompressor() // 6 strings together never distort
  out.connect(limit).connect(ctx.destination)
  const start = ctx.currentTime + 0.03
  const notes = shapeNotes(shape)
  playing = { out, sources: notes.map((n, i) => {
    const samples = pluck(noteHz(n), ctx.sampleRate)
    const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate)
    buffer.copyToChannel(samples, 0)
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.connect(out)
    src.start(start + i * gap)
    return src
  }) }
  return notes.length
}

export function stopSound() {
  if (!playing) return
  playing.out.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
  playing.sources.forEach((s) => s.stop(ctx.currentTime + 0.15))
  playing = null
}
