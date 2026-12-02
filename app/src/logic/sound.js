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
let made = 0 // when the engine was made (a new one is 'suspended' for a moment – that's fine)

// The one sound engine of the app (also used by the metronome, #114)
export function audio() {
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (navigator.audioSession) navigator.audioSession.type = 'playback' // iPhone: also in silent mode (newer iOS)
  // (#207) iPhone: after the app was paused, a call or another app's sound, the engine can be "interrupted" (or closed)
  // and resume() does nothing – every tap was silent. Then we start a new one, inside this tap.
  // (#221) Sheer, 2 Dec again: silent quiz on iPhone. iOS can also leave the engine "suspended" for good (no app switch
  // needed – e.g. Control Center / Do Not Disturb), and resume() then never ends. So: not running at a tap → a fresh one.
  if (ctx && ctx.state !== 'running' && (ctx.state !== 'suspended' || Date.now() - made > 1500)) { try { ctx.close().catch(() => {}) } catch { /* already closed */ } ctx = null; playing = null }
  if (!ctx) { ctx = new Ctx(); made = Date.now() }
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
  return ctx
}
// (#207) Back to the app with a sleeping engine → drop it; the next tap makes a fresh one.
// (#236) Sheer, 2 Dec: the quiz goes silent after leaving Safari and coming back. iPhone Safari can say "running" and
// still play nothing after that, so a check of the state isn't enough: leaving the page ALWAYS drops the engine.
function drop() { if (ctx) { try { ctx.close().catch(() => {}) } catch { /* fine */ } } ctx = null; playing = null }
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => { if (document.hidden || (ctx && ctx.state !== 'running')) drop() })
  window.addEventListener('pagehide', drop)
}
let playing = null // a new chord stops the old one

// (#221) A sound problem must never stop the tap (a quiz answer that "can't be clicked" = an error here before the pick)
export function playShape(shape, gap = 0.035) {
  try { return playNow(shape, gap) } catch (e) { console.warn('sound', e); ctx = null; playing = null; return 0 }
}
function playNow(shape, gap) {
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
  const p = playing
  playing = null
  try { // (#221) an old engine can throw here
    p.out.gain.setTargetAtTime(0, p.out.context.currentTime, 0.02)
    p.sources.forEach((s) => s.stop(p.out.context.currentTime + 0.15))
  } catch { /* already stopped */ }
}
