// (v10) Steady bars, automatic. Speed + start from the synced lyrics (steady.mjs). Each sung line = the span until the
// next line, on half bars. Its chords (from the chord page line with the same words) are spread EVENLY on half bars, the
// leftover going to the last chord – songs repeat a steady loop; the word a chord sits above is a poor clock.
// Intro / long instrumental gaps / outro = the song's own loop (the first verse lines' chords and lengths).
import { sim } from './lib.mjs'
import { segment } from './v4.mjs'
import { fitTempo } from './steady.mjs'
// (v10b) chords placed by where they sit in the words, over the time the line is SUNG (words × the song's beats per word),
// on half bars; the first chord starts the line; each chord at least a half bar
function place(chords, L, sungBeats) {
  if (!chords.length) return []
  const S = Math.max(2, Math.min(L, sungBeats))
  let pos = chords.map((c, i) => (i === 0 && c.frac <= 0.3 ? 0 : Math.round(c.frac * S / 2) * 2))
  for (let i = 1; i < pos.length; i++) if (pos[i] <= pos[i - 1]) pos[i] = pos[i - 1] + 2
  const keep = pos.map((p, i) => p <= L - 2 || i === 0)
  const cs = chords.filter((_, i) => keep[i]); pos = pos.filter((_, i) => keep[i])
  if (pos[0] > 0) { pos[0] = 0 }
  return cs.map((c, i) => [c.chord, (i + 1 < cs.length ? pos[i + 1] : L) - pos[i]])
}
function spread(chords, L) {
  const k = chords.length; if (!k) return []
  if (k * 2 > L) chords = chords.slice(0, Math.max(1, Math.floor(L / 2))) // too many chords for the line: keep the first
  const n = chords.length, base = Math.max(2, Math.floor(L / n / 2) * 2)
  return chords.map((c, i) => [c, i === n - 1 ? L - base * (n - 1) : base])
}
export function v10(units, lrc, hint, duration, MODE = "words", FORCE = null) {
  const real = lrc.filter((l) => l.text), times = real.map((l) => l.t)
  const f = FORCE || fitTempo(times, hint), spb = 60 / f.bpm
  const beatOf = (t) => Math.round((t - f.offset) / spb / 2) * 2
  const rows = units.filter((u) => u.kind === 'line')
  // a sung line is often split over 2–3 rows of the chord page → also try rows joined (chord positions re-scaled)
  const join = (rs) => {
    const total = rs.reduce((a, r) => a + r.lyric.length + 1, 0) || 1; let at = 0, chords = []
    for (const r of rs) { chords.push(...r.chords.map((c) => ({ chord: c.chord, frac: (at + c.frac * r.lyric.length) / total }))); at += r.lyric.length + 1 }
    return { kind: 'line', lyric: rs.map((r) => r.lyric).join(' '), chords, section: rs[0].section, row: rows.indexOf(rs[0]), n: rs.length }
  }
  const lines = []
  rows.forEach((r, i) => { for (let n = 1; n <= 3 && i + n <= rows.length; n++) { const rs = rows.slice(i, i + n); if (rs.every((x) => x.section === r.section)) lines.push(n === 1 ? { ...r, row: i, n: 1 } : join(rs)) } })
  // 1) each sung line → its page chords (in order) and section
  let pos = 0, sec = 'Verse', last = lines[0]?.chords || []
  const sung = real.map((l, li) => {
    let best = null, bs = 0, bc = null
    lines.forEach((u, ui) => {
      const whole = sim(u.lyric, l.text) - (u.n - 1) * 0.02, near = u.row >= pos - 1 && u.row <= pos + 3 ? 0.05 : 0
      if (whole + near > bs) { bs = whole + near; best = ui; bc = u.chords }
      if (whole < 0.8) { const sg = segment(u, l.text, null); if (sg && sg.sc + near > bs) { bs = sg.sc + near; best = ui; bc = sg.chords.filter((c) => c.chord) } }
    })
    let chords = last, own = false
    if (best != null && bs >= 0.5) { sec = lines[best].section || sec; chords = bc; own = true; pos = lines[best].row + (bc === lines[best].chords ? lines[best].n : 0) }
    last = chords
    return { start: beatOf(l.t), chords: chords.map((c) => ({ ...c })), sec, own }
  })
  // 2) a chord at the very end of a line: if the next line starts with its own chord, drop it (same chord again)
  //    or keep it in this line; if the next line has no chord at its start, it moves there
  for (let i = 0; i + 1 < sung.length; i++) {
    const a = sung[i].chords, nx = sung[i + 1].chords
    if (a.length > 1 && a[a.length - 1].frac >= 0.7) {
      if (nx.length && nx[0].frac <= 0.15) { if (nx[0].chord === a[a.length - 1].chord) a.pop() }
      else { nx.unshift({ chord: a.pop().chord, frac: 0 }) }
    }
  }
  // 3) spans: until the next line; a very long span = the line + an instrumental part
  const spans = sung.map((s, i) => (i + 1 < sung.length ? sung[i + 1].start : null) - s.start)
  const nw = real.map((l) => (l.text.match(/[A-Za-z\u05D0-\u05EA']+/g) || []).length || 1)
  const rates = spans.map((L, i) => (L > 0 ? L / nw[i] : null)).filter((x) => x).sort((a, b) => a - b)
  const perWord = rates[Math.floor(rates.length * 0.25)] || 0.6
  const typical = spans.filter((x) => x > 0).sort((a, b) => a - b)[Math.floor(spans.length / 2)] || 8
  const tl = []
  const put = (c, b, section) => { if (b > 0) tl.push([c, b, section]) }
  // the song's loop: the first sung lines with chords, with their spread lengths (about 4 bars)
  const loop = []
  for (let i = 0; i < sung.length && loop.reduce((a, x) => a + x[1], 0) < 16; i++) if (sung[i].chords.length) loop.push(...spread(sung[i].chords.map((c) => c.chord), Math.min(spans[i] > 0 ? spans[i] : typical, typical * 1.5 | 0 || 8)))
  const fillLoop = (beats, section, from = loop) => {
    if (!from.length) from = [['C', 4]]
    const P = from.reduce((a, x) => a + x[1], 0); let k = 0, done = 0
    // end the loop exactly where the next line starts: begin part-way in
    let skip = (P - (beats % P)) % P
    while (done < beats) { const [c, b] = from[k++ % from.length]; const use = Math.min(b - Math.min(skip, b), beats - done); skip = Math.max(0, skip - b); if (use > 0) { put(c, use, section); done += use } }
  }
  if (sung.length && sung[0].start > 0) fillLoop(sung[0].start, 'Intro')
  let secLoop = loop
  sung.forEach((s, i) => {
    let L = spans[i] != null ? spans[i] : typical
    let extra = 0
    if (L > typical * 2 && L >= 16) { extra = L - typical; L = typical }
    const label = /verse/i.test(s.sec) ? '' : s.sec
    const parts = MODE === 'even' ? spread(s.chords.map((c) => c.chord), Math.max(2, L)) : place(s.chords, Math.max(2, L), nw[i] * perWord)
    parts.forEach(([c, b]) => put(c, b, label))
    if (parts.length >= 2 && L >= 8) secLoop = parts
    if (extra) fillLoop(extra, 'Instrumental', loop)
  })
  // 4) to the real end with the loop
  if (duration) { const endB = Math.round((duration - f.offset) / spb / 4) * 4, have = tl.reduce((a, x) => a + x[1], 0); if (endB - have >= 4) fillLoop(endB - have, 'Outro', secLoop) }
  // merge repeats
  for (let k = tl.length - 1; k > 0; k--) if (tl[k][0] === tl[k - 1][0] && tl[k][2] === tl[k - 1][2]) { tl[k - 1][1] += tl[k][1]; tl.splice(k, 1) }
  return { tl, bpm: f.bpm, offset: f.offset }
}
