/* eslint-disable */
// (8 Dec, demo only) Smart play along: the hand-checked "best version" of a song – its real chord order and timing
// (parts: Intro, Verse, Chorus…), the record's speed and key, and its own strum "feel" per part (lessons + the record).
// Ported from the play-along research page (tools/play-along-research/player.js). Chord names only, no lyrics.
// ===== Sound: the app's own plucked string (logic/sound.js, Karplus-Strong, in tune) =====
function pluckSamples(hz, rate, seconds) {
  const out = new Float32Array(Math.floor(rate * seconds))
  const period = rate / hz - 0.5, size = Math.floor(period - 0.1), frac = period - size, c = (1 - frac) / (1 + frac)
  const ring = new Float32Array(size)
  let last = 0
  for (let i = 0; i < size; i++) ring[i] = last = 0.5 * (Math.random() * 2 - 1) + 0.5 * last
  const keep = Math.min(0.9985, 0.001 ** (1 / (hz * 6)))
  let prev = 0, inPrev = 0, outPrev = 0
  for (let i = 0; i < out.length; i++) {
    const x = ring[i % size]
    out[i] = x
    const avg = keep * 0.5 * (x + prev)
    prev = x
    const tuned = c * avg + inPrev - c * outPrev
    inPrev = avg; outPrev = tuned
    ring[i % size] = tuned
  }
  const fade = Math.floor(rate * 0.3)
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade
  return out
}
let ctx = null, bus = null
const cache = {}
function engine() {
  if (ctx && ctx.state !== 'closed') { ctx.resume(); return ctx }
  ctx = new (window.AudioContext || window.webkitAudioContext)()
  const comp = ctx.createDynamicsCompressor()
  bus = ctx.createGain(); bus.gain.value = 0.55
  // a little room: a short made-up reverb, mixed in softly
  const rev = ctx.createConvolver(), len = Math.floor(ctx.sampleRate * 1.1), ir = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3 }
  rev.buffer = ir
  const wet = ctx.createGain(); wet.gain.value = 0.14
  bus.connect(comp); bus.connect(rev).connect(wet).connect(comp); comp.connect(ctx.destination)
  for (const k in cache) delete cache[k]
  return ctx
}
function buffer(midi) {
  if (cache[midi]) return cache[midi]
  const s = pluckSamples(440 * 2 ** ((midi - 69) / 12), ctx.sampleRate, 3)
  const b = ctx.createBuffer(1, s.length, ctx.sampleRate); b.copyToChannel(s, 0)
  return (cache[midi] = b)
}
// One voice per string: playing a string again stops the note it was ringing (like a real guitar)
const voices = []
function hit(string, midi, t, vol, short = 0) {
  const old = voices[string]
  if (old) { try { old.g.gain.setTargetAtTime(0, t, 0.015); old.s.stop(t + 0.1) } catch { /* done */ } }
  const s = ctx.createBufferSource(), g = ctx.createGain(), tone = ctx.createBiquadFilter()
  s.buffer = buffer(midi)
  tone.type = 'lowpass'; tone.frequency.value = short ? 1400 : 2600 + vol * 2600 // soft = darker, like a real strum
  g.gain.setValueAtTime(vol, t)
  if (short) g.gain.setTargetAtTime(0, t + short, 0.03) // palm mute / let go
  s.connect(tone).connect(g).connect(bus); s.start(t)
  voices[string] = { s, g }
}
function dampAll(t) { voices.forEach((v, i) => { if (v) { try { v.g.gain.setTargetAtTime(0, t, 0.02); v.s.stop(t + 0.12) } catch { /* done */ } voices[i] = null } }) }
function chuck(t) { // muted "chk" on the strings
  const n = Math.floor(ctx.sampleRate * 0.05), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8; g.gain.value = 0.5
  s.connect(f).connect(g).connect(bus); s.start(t)
}
function click(t, hi) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.frequency.value = hi ? 1600 : 1100; g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04)
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.05)
}

// ===== Patterns: 16 steps a bar (16th notes). D/U = down/up strum, d/u = soft, M = muted down, x = muted hit =====
export const STRUMS = {
  pop:        { name: 'Pop strum', s: 'D---D-U---U-D-U-' },
  riptide:    { name: 'Driving strum', s: 'D-d-U-U-D-u-D-U-' },
  backbeat:   { name: 'Steady 8ths + hit', s: 'D-u-x-u-D-u-x-u-' },
  rock:       { name: 'Rock, muted downs', s: 'M-M-M-M-M-M-M-M-' },
  ballad:     { name: 'Slow ballad', s: 'D-------D---u-d-' },
  wonderwall: { name: 'Wonderwall feel (light, bouncy)', s: 'D-d-D-du-uDu-D-u', swing: 0.18 },
  busy16:     { name: 'Busy 16ths', s: 'D-D-D-DU-UDUD-DU' },
  // (v8) from a Wonderwall lesson chart (16th notes, 2 bars); small letters = light strokes; the last "a" (U) is the push
  ww_lesson:  { name: 'Wonderwall – lesson pattern (2 bars)', s: 'D-D-D-DUdUD-D-DU' + 'DuD-D-DUDuDuDuDU', swing: 0.08 },
  ww_pre:     { name: 'Wonderwall – pre-chorus (8ths)', s: 'D---D-U-D-U-D-U-', swing: 0.08 },
  // (v9) from lessons: Riptide "D DU UDU" on every chord (2 beats), chorus with a muted hit, bridge busier
  rip_verse:  { name: 'Riptide – lesson strum (D DU UDU)', s: 'D-DU-UDUD-DU-UDU', swing: 0.05 },
  rip_chorus: { name: 'Riptide – chorus (D xU UDU)', s: 'D-xU-UDUD-xU-UDU', swing: 0.05 },
  rip_bridge: { name: 'Riptide – bridge (busier)', s: 'D-DU-UDUDUDUDUDU', swing: 0.05 },
  // Let It Be: "D DDU" on every chord (2 beats); Stand by Me: steady 8ths, light ups
  lib:        { name: 'Let It Be – lesson strum (D DDU)', s: 'D---D-DUD---D-DU' },
  sbm:        { name: 'Stand by Me – steady 8ths', s: 'D-u-D-u-D-u-D-u-' },
  // (8 Dec) demo songs: each song's own strum
  shake: {name: "Shake It Off – 8ths with a backbeat",s: "D-U-x-U-D-U-x-U-"},
  folk: {name: "Folk strum (D DU UDU)",s: "D-DU-UDUD-DU-UDU",swing: 0.05},
  pop8: {name: "Pop strum (D D U U D U)",s: "D---D-U---U-D-U-"},
  pop2: {name: "Pop strum, 2 chords a bar",s: "D---D-U-D---D-U-"},
  drive16: {name: "Driving 16ths",s: "D-DUD-DUD-DUD-DU"},
  soft16: {name: "Soft 16ths",s: "D-dUd-dUD-dUd-dU"},
  oasis: {name: "Oasis 16ths",s: "D-DUDUDUD-DUDUDU",swing: 0.05},
  steady8: {name: "Steady 8ths",s: "D-u-D-u-D-u-D-u-"},
  downs8: {name: "Steady down strokes",s: "D-d-D-d-D-d-D-d-"},
  funk: {name: "Funky with muted hits",s: "D-xU-UxUD-xU-UxU"},
  mute8: {name: "Palm-muted 8ths",s: "M-M-M-M-M-M-M-M-"},
  wica: {name: "Punk 8ths, muted",s: "D-MUD-UMD-MUD-UM"},
  ballad4: {name: "Ballad, quarter notes",s: "D---D---D---D-u-"},
  stacc: {name: "Short strokes (like the strings)",s: "D-x-D-x-D-x-D-x-"},
  stomp: {name: "Stomp (down + hit)",s: "D---x---D-D-x---"},
  dreams: {name: "Dreams – light 16ths",s: "D-dU-UdUD-dU-UdU",swing: 0.06},
}
// Picking: B = the chord's bass string, A = the string above it (alternate bass), 1-3 = the top strings (1 = thinnest)
export const PICKS = {
  arp:    { name: 'Arpeggio', s: ['B', '', '3', '', '2', '', '1', '', '2', '', '3', '', '2', '', '1', ''] },
  travis: { name: 'Travis (bass + fingers)', s: ['B', '', '1', '', 'A', '', '2', '', 'B', '', '1', '', 'A', '', '2', '3'] },
}
const ACCENT = [1, 0.5, 0.65, 0.5, 0.8, 0.5, 0.65, 0.5, 0.9, 0.5, 0.65, 0.5, 0.8, 0.5, 0.65, 0.5]
const human = () => (Math.random() - 0.5) * 0.012 // a few ms early/late, like a person

function strings(shape, transpose) { return shape.map((n) => (n == null ? null : n + transpose)) }
function playStep(kind, pat, step, shape, t, chordStart) {
  const st = step % 16, acc = ACCENT[st], tok = pat[step % pat.length]
  if (!tok || tok === '-') return
  const on = shape.map((n, i) => (n == null ? null : [i, n])).filter(Boolean) // [string index 0=low E, midi]
  if (kind === 'pick') {
    const bass = on[0], alt = on[1] || on[0], top = on.slice(-3)
    const pickOne = tok === 'B' ? bass : tok === 'A' ? alt : top[3 - Number(tok)] || top[top.length - 1]
    if (pickOne) hit(pickOne[0], pickOne[1], t + human(), (tok === 'B' || tok === 'A' ? 0.55 : 0.4) * (0.75 + acc * 0.25))
    return
  }
  if (tok === 'x') { chuck(t + human()); dampAll(t); return }
  const down = tok === 'D' || tok === 'd' || tok === 'M'
  const soft = tok === 'd' || tok === 'u'
  const list = down ? (tok === 'M' ? on.slice(0, 3) : soft ? on.slice(-4) : on) : on.slice(-(soft ? 3 : 4)).reverse() // soft strokes touch only the top strings
  const gap = down ? 0.011 : 0.008, base = (soft ? 0.11 : down ? 0.3 : 0.2) * (0.7 + acc * 0.3)
  const t0 = t + human()
  list.forEach(([s, n], i) => hit(s, n, t0 + i * gap, base * (down ? 1 - i * 0.04 : 1 - i * 0.08), tok === 'M' ? 0.09 : 0))
}

// ===== Player (one song at a time) =====

// ===== Player (one song at a time) =====
// ui: { bpm(), kind(), click(), countIn(), transpose(), show(idx), arrows(pat, at, kind), done() }
let run = null
export function stopSmart() { if (run) { clearTimeout(run.timer); if (ctx) dampAll(ctx.currentTime); const u = run.ui; run = null; u.done() } }
export function nudgeSmart(sec) { if (run) run.nudge += sec }
export function startSmart(song, ui, from = 0, opt = {}) {
  stopSmart(); engine()
  const tl = song.tl
  const steps = [] // per 16th: index into tl
  tl.forEach(([, beats], i) => { for (let k = 0; k < beats * 4; k++) steps.push(i) })
  let i = Math.max(0, steps.indexOf(from)), t = ctx.currentTime + 0.12, lastChord = -1
  // "Singing starts now": jump to the first sung beat; skip the time until the first note + a tap delay (0.15 s)
  if (opt.sing != null) i = Math.round(opt.sing * 4 + (0.12 + 0.15) / (60 / ui.bpm() / 4))
  // a 1-bar count-in (4 clicks) before the song's first beat
  else if (from === 0 && ui.countIn()) { const beat = 60 / ui.bpm(); for (let k = 0; k < 4; k++) click(t + k * beat, k === 0); t += 4 * beat }
  const r = { ui, timer: 0, nudge: 0 }
  run = r
  const tick = () => {
    if (run !== r) return
    const bpm = ui.bpm(), sixteenth = 60 / bpm / 4
    if (r.nudge) { t = Math.max(ctx.currentTime + 0.02, t + r.nudge); r.nudge = 0 } // ◀ ▶ fine-tune
    while (t < ctx.currentTime + 0.25) {
      if (i >= steps.length) { const end = (t - ctx.currentTime) * 1000; setTimeout(() => { if (run === r) stopSmart() }, Math.max(0, end + 600)); return }
      const cur = steps[i], nxt = steps[i + 1] ?? cur, kind = ui.kind()
      // the push: the new chord comes one 16th early (on the "a" before the beat), like the lesson and the record
      const idx = song.push && kind === 'strum' && nxt !== cur ? nxt : cur
      const shape = strings(song.shapes[tl[idx][0]], ui.transpose ? ui.transpose() : song.capo || 0) // (8 Dec) capo switch
      const sKey = song.patBy?.[tl[cur][2]] || song.strum // another pattern for one part of the song
      const pat = kind === 'pick' ? PICKS[song.pick].s : STRUMS[sKey].s
      if (idx !== lastChord && kind === 'pick') dampAll(t) // a new chord: let go of the old strings
      lastChord = idx
      const sw = kind === 'strum' ? (STRUMS[sKey].swing || 0) : 0
      const arr = typeof pat === 'string' ? pat.split('') : pat
      playStep(kind, arr, i, shape, t + (i % 2 ? sw * sixteenth : 0))
      if (ui.click() && i % 4 === 0) click(t, i % 16 === 0)
      const at = i, when = (t - ctx.currentTime) * 1000
      setTimeout(() => { if (run !== r) return; ui.show(idx); ui.arrows(arr, at, kind) }, Math.max(0, when))
      t += sixteenth; i++
    }
    r.timer = setTimeout(tick, 50)
  }
  tick()
}
