import { sim, words } from './lib.mjs'
// (v5) the part of a page line that has the words of a sung line → that part's chords (frac rescaled to the part)
export function segment(u, text, playing) {
  const toks = [...u.lyric.toLowerCase().replace(/[\u0591-\u05C7]/g, '').matchAll(/[a-z']+|[\u05D0-\u05EA]+/g)].map((m) => ({ w: m[0], at: m.index }))
  const want = words(text); if (!toks.length || !want.length) return null
  const W = new Set(want)
  // best window of page words of about the sung line's length
  let best = null
  for (let a = 0; a < toks.length; a++) for (let b = a; b < Math.min(toks.length, a + want.length + 3); b++) {
    const win = toks.slice(a, b + 1); const hit = win.filter((t) => W.has(t.w)).length
    const sc = hit / Math.max(want.length, win.length)
    if (!best || sc > best.sc) best = { sc, a, b }
  }
  if (!best || best.sc < 0.5) return null
  const L = u.lyric.length || 1
  const s0 = best.a ? (toks[best.a - 1].at + toks[best.a - 1].w.length + toks[best.a].at) / 2 / L : 0
  const s1 = best.b + 1 < toks.length ? (toks[best.b].at + toks[best.b].w.length + toks[best.b + 1].at) / 2 / L : 1
  const inside = u.chords.filter((c) => c.frac >= s0 - 0.02 && c.frac < s1 - 0.02)
  const before = u.chords.filter((c) => c.frac < s0 - 0.02).pop()
  const out = inside.map((c) => ({ chord: c.chord, frac: Math.max(0, (c.frac - s0) / Math.max(0.05, s1 - s0)) }))
  if (before && (!out.length || out[0].frac > 0.15)) out.unshift({ chord: before.chord, frac: 0 })
  return { sc: best.sc, chords: out.length ? out : [{ chord: playing, frac: 0 }] }
}
// v4: like v3 (the real song leads), but inside a line chords sit on BAR lines:
// - the line = B bars (its real length); the sung part = min(B, max(2, n)) bars; chord k goes to bar floor(frac*sung)
// - a chord at the very end (frac ≥ 0.8) sharing a bar with the one before → it starts the NEXT line instead
// - the line's first bar has no chord of its own → the chord that was playing goes on
// - two chords in one bar → half a bar each (3+ → split evenly)
export function v4(units, lrc, bpm, opt = {}) {
  const END = opt.end ?? 0.8
  const lines = units.filter((u) => u.kind === 'line')
  const intro = []
  for (const u of units) { if (u.kind === 'line') break; intro.push(u) }
  const beat = 60 / bpm, tl = []
  const real = lrc.filter((l) => l.text)
  const OFF = opt.offset || 0
  const introBeats = real.length ? Math.round((real[0].t - OFF) / beat / (opt.grid ?? 2)) * (opt.grid ?? 2) : 0
  let filled = 0, i = 0
  // (v5) no intro on the page → the first lines' chords, a bar each (intros usually play the verse's chords)
  const firstChords = lines.slice(0, 4).flatMap((u) => u.chords.map((c) => c.chord)).filter((c, k, a) => k === 0 || c !== a[k - 1])
  const introSrc = intro.length ? intro : (firstChords.length ? firstChords : ['C']).map((c) => ({ chord: c, beats: 4 }))
  while (filled + 1e-9 < introBeats) { const u = introSrc[i++ % introSrc.length]; const b = Math.min(u.beats, introBeats - filled); tl.push({ chord: u.chord, beats: b, section: 'Intro' }); filled += b }
  let playing = tl.length ? tl[tl.length - 1].chord : lines[0]?.chords[0]?.chord, carry = null, pos = 0, lastChords = lines[0]?.chords || []
  let sec = 'Verse'
  const push = (chord, beats, line) => { if (beats <= 0) return; tl.push({ chord, beats, line, section: sec }); playing = chord }
  real.forEach((l, li) => {
    let best = null, bs = 0, bc = null
    lines.forEach((u, ui) => {
      const whole = sim(u.lyric, l.text), near = ui >= pos - 1 && ui <= pos + 3 ? 0.05 : 0
      if (whole + near > bs) { bs = whole + near; best = ui; bc = u.chords }
      if (opt.segments !== false && whole < 0.8) { const sg = segment(u, l.text, playing); if (sg && sg.sc + near > bs) { bs = sg.sc + near; best = ui; bc = sg.chords } }
    })
    let chords = lastChords
    if (best != null && bs >= 0.5) { sec = lines[best].section || sec; chords = bc; pos = best + (bc === lines[best].chords ? 1 : 0) }
    lastChords = chords
    const end = (li + 1 < real.length ? real[li + 1].t : l.t + 16 * beat) - OFF
    const G = opt.grid ?? 2, startBeat = filled, len = Math.max(G, Math.round(end / beat / G) * G - startBeat)
    const B = Math.max(1, Math.round(len / 4)), sung = Math.min(B, Math.max(2, chords.length))
    // bar for each chord
    let items = chords.map((c) => ({ chord: c.chord, frac: c.frac, bar: Math.min(sung - 1, Math.floor(c.frac * sung)) }))
    let nextCarry = null
    if (items.length > 1) { const last = items[items.length - 1], prev = items[items.length - 2]; if (last.frac >= END && last.bar === prev.bar && li + 1 < real.length) { nextCarry = last.chord; items.pop() } }
    if (carry) items.unshift({ chord: carry, bar: 0 })
    else if (!items.length || items[0].bar > 0) items.unshift({ chord: playing, bar: 0 })
    carry = nextCarry
    // beats: group by bar
    const byBar = new Map(); items.forEach((it) => { if (!byBar.has(it.bar)) byBar.set(it.bar, []); byBar.get(it.bar).push(it.chord) })
    const bars = [...byBar.keys()].sort((a, b) => a - b)
    let first = true
    bars.forEach((bar, k) => {
      const until = k + 1 < bars.length ? bars[k + 1] * 4 : len
      const span = until - bar * 4, cs = byBar.get(bar)
      const each = cs.length > 1 ? Math.max(1, Math.floor(Math.min(span, 4) / cs.length)) : span
      cs.forEach((c, j) => { const b = j === cs.length - 1 ? span - each * (cs.length - 1) : each; push(c, b, first ? lrc.indexOf(l) : null); first = false })
    })
    filled = startBeat + len
  })
  // (v6) after the last sung line: play to the real end with the page's last instrumental part (solo / outro bars),
  // or else the last section's chords, a bar each
  if (opt.duration) {
    const endBeat = Math.round((opt.duration - OFF) / beat / 4) * 4
    let lastLine = -1; units.forEach((u, k) => { if (u.kind === 'line') lastLine = k })
    let tail = units.slice(lastLine + 1).filter((u) => u.kind === 'bar')
    if (!tail.length) { const solo = units.filter((u) => u.kind === 'bar' && /solo|outro|ending|instrumental/i.test(u.section || '')); tail = solo }
    if (!tail.length) tail = lastChords.map((c) => ({ chord: c.chord, beats: 4 }))
    sec = tail[0]?.section && !/verse/i.test(tail[0].section) ? tail[0].section : 'Outro'
    let k = 0
    while (filled + 4 <= endBeat && tail.length) { const u = tail[k++ % tail.length]; push(u.chord, u.beats || 4, null); filled += u.beats || 4 }
  }
  // merge the same chord back to back (keep the line mark of the first)
  for (let k = tl.length - 1; k > 0; k--) if (tl[k].chord === tl[k - 1].chord && tl[k].line == null && tl[k].section === tl[k - 1].section) { tl[k - 1].beats += tl[k].beats; tl.splice(k, 1) }
  return tl
}
