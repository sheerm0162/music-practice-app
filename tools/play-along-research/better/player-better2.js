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
let partVol = 1 // (9 Dec) louder / softer per part of the song
function hit(string, midi, t, vol, short = 0) {
  const old = voices[string]
  if (old) { try { old.g.gain.setTargetAtTime(0, t, 0.015); old.s.stop(t + 0.1) } catch { /* done */ } }
  const s = ctx.createBufferSource(), g = ctx.createGain(), tone = ctx.createBiquadFilter()
  s.buffer = buffer(midi)
  tone.type = 'lowpass'; tone.frequency.value = short ? 1400 : 2600 + vol * 2600 // soft = darker, like a real strum
  g.gain.setValueAtTime(vol * partVol, t)
  if (short) g.gain.setTargetAtTime(0, t + short, 0.03) // palm mute / let go
  s.connect(tone).connect(g).connect(bus); s.start(t)
  voices[string] = { s, g }
}
function dampAll(t) { voices.forEach((v, i) => { if (v) { try { v.g.gain.setTargetAtTime(0, t, 0.02); v.s.stop(t + 0.12) } catch { /* done */ } voices[i] = null } }) }
function chuck(t) { // muted "chk" on the strings
  const n = Math.floor(ctx.sampleRate * 0.05), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.8; g.gain.value = 0.5 * partVol
  s.connect(f).connect(g).connect(bus); s.start(t)
}
function click(t, hi) {
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.frequency.value = hi ? 1600 : 1100; g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.04)
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.05)
}

// ===== Patterns: 16 steps a bar (16th notes). D/U = down/up strum, d/u = soft, M = muted down, x = muted hit =====
const STRUMS = {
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
  // (9 Dec) better versions – Shape of You: the 3-3-2 rhythm on every chord, stronger part by part
  sy_verse:   { name: 'Shape of You – verse (3-3-2 + clap on 4)', s: 'D--d--d-D--dx-d-' },
  r1_sy_verse:   { name: 'Shape of You – verse (light 3-3-2)', s: 'D--d--d-D--d--d-' },
  sy_pre:     { name: 'Shape of You – pre-chorus (3-3-2 + hit)', s: 'D--Dx-D-D--Dx-D-' },
  sy_chorus:  { name: 'Shape of You – chorus', s: 'D--DxuD-D--DxuDu' },
  sy_post:    { name: 'Shape of You – "Oh I"', s: 'D--D--D-D--D--D-' },
  sy_bridge:  { name: 'Shape of You – "Come on, be my baby"', s: 'D-uDxuDuD-uDxuDu' },
  // עוד פעם: muted chugs in the verse, big open hits in the מעבר, driving chorus
  od_verse:   { name: 'עוד פעם – verse (straight 8ths, muted)', s: 'D-M-D-M-D-D-D-M-' },
  r1_od_verse:   { name: 'עוד פעם – verse (muted chugs)', s: 'D-M-M-MuD-M-M-Mu' },
  od_maavar:  { name: 'עוד פעם – מעבר (straight 8ths, open)', s: 'D-D-D-D-D-D-D-D-' },
  r1_od_maavar:  { name: 'עוד פעם – מעבר (open hits)', s: 'D-----D-D---D-U-' },
  od_chorus:  { name: 'עוד פעם – chorus (8ths + ups)', s: 'D-DuD-DUD-DuD-DU' },
  r1_od_chorus:  { name: 'עוד פעם – chorus (driving)', s: 'D-DU-UDUD-DU-UDU' },
  // Matilda (if you switch to Strum): soft and open
  mat_strum:  { name: 'Matilda – soft strum', s: 'D-----d-D---d-u-' },
  mat_strum_ch: { name: 'Matilda – chorus strum', s: 'D---d-u-D-u-d-u-' },
}
// Picking: B = the chord's bass string, A = the string above it (alternate bass), 1-3 = the top strings (1 = thinnest)
const PICKS = {
  arp:    { name: 'Arpeggio', s: ['B', '', '3', '', '2', '', '1', '', '2', '', '3', '', '2', '', '1', ''] },
  travis: { name: 'Travis (bass + fingers)', s: ['B', '', '1', '', 'A', '', '2', '', 'B', '', '1', '', 'A', '', '2', '3'] },
  // (9 Dec) Matilda: thumb on the bass (the walk D G A G), fingers on top; fuller in the chorus, rolling in the bridge
  mat_verse:  { name: 'Matilda – verse picking (8ths)', s: ['B', '', '2', '', '3', '', '1', '', 'A', '', '2', '', '3', '', '1', ''] },
  r1_mat_verse:  { name: 'Matilda – verse picking', s: ['B', '', '2', '1', '3', '', '2', '', 'A', '', '2', '1', '3', '', '2', ''] },
  mat_chorus: { name: 'Matilda – chorus picking (8ths, fuller)', s: ['B', '', '1', '', '2', '', '3', '', 'A', '', '1', '', '2', '', '3', '2'] },
  r1_mat_chorus: { name: 'Matilda – chorus picking', s: ['B', '', '1', '', '2', '3', '1', '', 'A', '', '1', '', '2', '3', '1', '2'] },
  mat_bridge: { name: 'Matilda – bridge (rolling 8ths)', s: ['B', '', '3', '', '2', '', '1', '2', 'A', '', '3', '', '2', '', '1', '2'] },
  r1_mat_bridge: { name: 'Matilda – bridge (rolling)', s: ['B', '', '3', '2', '1', '2', '3', '2', 'A', '', '3', '2', '1', '2', '3', '2'] },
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
let run = null
function stopAll() { if (run) { clearTimeout(run.timer); if (ctx) dampAll(ctx.currentTime); run.ui.done(); run = null } }
function start(song, mode, ui, from = 0, opt = {}) {
  stopAll(); engine()
  const tl = mode === 'now' ? song.uniq.map((c) => [c, 4]) : song.tl
  const steps = [] // per 16th: index into tl
  tl.forEach(([, beats], i) => { for (let k = 0; k < beats * 4; k++) steps.push(i) })
  let i = Math.max(0, steps.indexOf(from)), t = ctx.currentTime + 0.12, lastChord = -1
  // (8 Dec) "singing starts now": jump to the first sung beat; skip the time until the first note + a tap delay (0.15 s)
  if (opt.sing != null) i = Math.round(opt.sing * 4 + (0.12 + 0.15) / (60 / ui.bpm() / 4))
  // (8 Dec) a 1-bar count-in (4 clicks) before the song's first beat
  else if (mode === 'new' && from === 0 && ui.countIn()) { const beat = 60 / ui.bpm(); for (let k = 0; k < 4; k++) click(t + k * beat, k === 0); t += 4 * beat }
  const r = { ui, timer: 0, nudge: 0 }
  run = r
  const tick = () => {
    if (run !== r) return
    const bpm = ui.bpm(), sixteenth = 60 / bpm / 4
    if (r.nudge) { t = Math.max(ctx.currentTime + 0.02, t + r.nudge); r.nudge = 0 } // (8 Dec) ◀ ▶ fine-tune
    while (t < ctx.currentTime + 0.25) {
      const cur = steps[i % steps.length], nxt = steps[(i + 1) % steps.length], kind = ui.kind()
      // (v8) the push: the new chord comes one 16th early (on the "a" before the beat), like the lesson and the record
      const idx = song.push && kind === 'strum' && mode !== 'now' && nxt !== cur ? nxt : cur
      const shape = strings(song.shapes[tl[idx][0]], mode === 'now' ? 0 : song.transpose)
      const own = ui.strum() === song.strum && song.patBy?.[tl[cur][2]] // (v8) another pattern for one part of the song
      const sKey = own || ui.strum()
      const ownPick = ui.pick() === song.pick && song.pickBy?.[tl[cur][2]] // (9 Dec) another picking for one part
      const pat = mode === 'now' ? (kind === 'pick' ? PICKS.arp.s : STRUMS.pop.s) : (kind === 'pick' ? PICKS[ownPick || ui.pick()].s : STRUMS[sKey].s)
      partVol = mode === 'now' ? 1 : (song.volBy?.[tl[cur][2]] ?? 1)
      if (idx !== lastChord && kind === 'pick') dampAll(t) // a new chord: let go of the old strings
      lastChord = idx
      const sw = kind === 'strum' && mode !== 'now' ? (STRUMS[sKey].swing || 0) : 0
      playStep(kind, typeof pat === 'string' ? pat.split('') : pat, i, shape, t + (i % 2 ? sw * sixteenth : 0))
      if (ui.click() && i % 4 === 0) click(t, i % 16 === 0)
      const at = i, when = (t - ctx.currentTime) * 1000, patNow = typeof pat === 'string' ? pat.split('') : pat, kNow = kind
      setTimeout(() => { if (run !== r) return; ui.show(idx, tl); ui.arrows(patNow, at, kNow) }, Math.max(0, when))
      t += sixteenth; i++
    }
    r.timer = setTimeout(tick, 50)
  }
  tick()
}

// ===== UI =====
const root = document.getElementById('songs')
for (const song of SONGS) {
  const el = document.createElement('article')
  el.className = 'song'
  const id = 's' + SONGS.indexOf(song)
  el.innerHTML = `
    <div class="top"><div><h2 dir="auto">${song.title}</h2><small dir="auto">${song.artist} · ${song.style}</small></div>
      <div class="bpm"><b class="bv">${Math.round(song.bpm)}</b><small>BPM</small></div></div>
    <div class="tags">
      <span class="tag ${song.bpmNote === 'unknown' || /hand/.test(song.bpmNote) ? 'warn' : ''}">Speed: ${song.bpmNote === 'unknown' ? 'unknown' : song.bpmNote}</span>
      <span class="tag ${song.timed ? '' : 'warn'}">${song.timed ? 'Follows the real song (synced lyrics)' : 'No synced lyrics: chord page order'}</span>
      ${song.keyNote ? `<span class="tag warn">Key: ${song.keyNote}</span>` : ''}
    </div>
    <div class="modes">
      <button class="mode" data-m="now" aria-pressed="false">▶ Now</button>
      <button class="mode new" data-m="new" aria-pressed="false">▶ Like the song</button>
      <button class="mode stop" hidden>■ Stop</button>
    </div>
    <div class="now"><span class="cur">–</span><span class="nxt"></span><span class="sec" dir="auto"></span></div>
    <div class="arrows" dir="ltr" aria-label="Strum pattern"></div>
    <small class="hint">Tap a chord or a part name below to play from there.</small>
    <div class="strip" dir="ltr"></div>
    <div class="ctl">
      <span class="seg" role="group" aria-label="Strum or pick"><button data-k="strum">Strum</button><button data-k="pick">Pick</button></span>
      <label class="chk"><input type="checkbox" id="${id}-click"> Click</label>
      <label class="chk"><input type="checkbox" class="ci" checked> Count-in</label>
    </div>
    ${song.sing != null ? `<div class="ctl sync"><button class="singnow">🎤 Singing starts now</button>
      <span class="seg" role="group" aria-label="Fine-tune"><button class="nud" data-d="-0.05" title="Guitar 0.05 s earlier">◀ earlier</button><button class="nud" data-d="0.05" title="Guitar 0.05 s later">later ▶</button></span></div>
    <small class="hint">With the record: start the real song, and tap 🎤 the moment the singing starts – the guitar jumps into place. Then fine-tune with ◀ ▶.</small>` : ''}
    <div class="ctl"><label class="speed" for="${id}-sp">Speed <input type="range" min="40" max="200" step="0.01" value="${song.bpm}" id="${id}-sp"><output>${song.bpm} BPM</output></label></div>
    <div class="links"><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(song.title + ' ' + song.artist)}" target="_blank" rel="noopener">Hear the real song ↗</a><a href="${song.url}" target="_blank" rel="noopener">Chord page ↗</a></div>`
  root.append(el)
  let kind = song.defaultKind, mode = null, strum = song.strum, pick = song.pick
  const range = el.querySelector('input[type=range]'), out = el.querySelector('output'), strip = el.querySelector('.strip'), clickBox = el.querySelector('input[type=checkbox]')
  const fillSel = () => {
    // (v9) no pattern list (Sheer): each song plays its own strum / picking
    el.querySelectorAll('.seg button').forEach((x) => x.setAttribute('aria-pressed', x.dataset.k === kind))
  }
  fillSel()
  range.oninput = () => { out.textContent = range.value + ' BPM'; el.querySelector('.bv').textContent = Math.round(range.value) }
  el.querySelectorAll('.seg button').forEach((b) => (b.onclick = () => { kind = b.dataset.k; fillSel() }))
  const drawStrip = (tl) => {
    let last = null
    strip.innerHTML = tl.map(([c, beats, sec], i) => {
      const lab = sec && sec !== last ? `<em class="lab" dir="auto">${sec}</em>` : ''
      last = sec
      return lab + `<span data-i="${i}" style="min-width:${Math.max(22, beats * 9, c.length * 8 + 10)}px">${c}</span>`
    }).join('')
  }
  drawStrip(song.tl)
  const ui = {
    bpm: () => (mode === 'now' ? 60 : +range.value), kind: () => kind, strum: () => strum, pick: () => pick, click: () => mode === 'now' || clickBox.checked, countIn: () => el.querySelector('.ci').checked,
    show: (idx, tl) => {
      el.querySelector('.cur').textContent = tl[idx][0]
      el.querySelector('.nxt').textContent = 'next: ' + tl[(idx + 1) % tl.length][0]
      el.querySelector('.sec').textContent = tl[idx][2] || ''
      strip.querySelectorAll('span[data-i]').forEach((s) => { const i = +s.dataset.i; s.className = i === idx ? 'on' : i < idx ? 'done' : '' })
      strip.querySelector(`span[data-i="${idx}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    },
    // (v8) the strum arrows (↓ ↑) of this bar, the one playing now lit up; picking shows the strings
    arrows: (pat, at, k) => {
      const bar = Math.floor((at % pat.length) / 16) * 16, cnt = ['1', 'e', '&', 'a']
      const box = el.querySelector('.arrows'), sig = pat.join('') + bar + k
      if (box.dataset.sig !== sig) {
        box.dataset.sig = sig
        box.innerHTML = Array.from({ length: 16 }, (_, j) => {
          const tok = pat[bar + j] || '-'
          const sym = k === 'pick' ? (tok === 'B' ? 'B' : tok === 'A' ? 'A' : tok || '·') : { D: '↓', d: '↓', U: '↑', u: '↑', M: '↓', x: '✕' }[tok] || '·'
          const cls = tok === '-' || tok === '' ? 'rest' : /[du]/.test(tok) ? 'soft' : tok === 'M' ? 'mute' : ''
          return `<span class="${cls}"><b>${sym}</b><small>${j % 4 ? cnt[j % 4] : j / 4 + 1}</small></span>`
        }).join('')
      }
      box.querySelectorAll('span').forEach((x, j) => x.classList.toggle('on', j === at % 16))
    },
    done: () => { mode = null; el.querySelectorAll('.mode').forEach((b) => b.setAttribute('aria-pressed', 'false')); el.querySelector('.stop').hidden = true; drawStrip(song.tl); el.querySelector('.cur').textContent = '–'; el.querySelector('.nxt').textContent = ''; el.querySelector('.sec').textContent = ''; const ab = el.querySelector('.arrows'); ab.innerHTML = ''; ab.dataset.sig = '' },
  }
  el.querySelectorAll('.mode[data-m]').forEach((b) => (b.onclick = () => {
    stopAll(); mode = b.dataset.m; b.setAttribute('aria-pressed', 'true'); el.querySelector('.stop').hidden = false
    drawStrip(mode === 'now' ? song.uniq.map((c) => [c, 4]) : song.tl)
    start(song, mode, ui)
  }))
  el.querySelector('.stop').onclick = stopAll
  el.querySelector('.singnow')?.addEventListener('click', () => {
    stopAll(); mode = 'new'; el.querySelector('.mode.new').setAttribute('aria-pressed', 'true'); el.querySelector('.stop').hidden = false
    drawStrip(song.tl); start(song, mode, ui, 0, { sing: song.sing })
  })
  el.querySelectorAll('.nud').forEach((b) => (b.onclick = () => { if (run && run.ui === ui) run.nudge += +b.dataset.d }))
  // tap a chord or a part name in the strip → play from there ("Like the song")
  strip.onclick = (e) => {
    const target = e.target.closest('span[data-i], em.lab')
    if (!target) return
    const i = target.matches('em') ? +target.nextElementSibling.dataset.i : +target.dataset.i
    stopAll(); mode = 'new'; el.querySelector('.mode.new').setAttribute('aria-pressed', 'true'); el.querySelector('.stop').hidden = false
    drawStrip(song.tl); start(song, mode, ui, i)
  }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stopAll() })
