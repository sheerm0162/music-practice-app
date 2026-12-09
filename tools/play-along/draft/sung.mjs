// (v10) Steady bars, automatic. Speed + start from the synced lyrics (steady.mjs). Each sung line = the span until the
// next line, on half bars. Its chords (from the chord page line with the same words) are spread EVENLY on half bars, the
// leftover going to the last chord – songs repeat a steady loop; the word a chord sits above is a poor clock.
// Intro / long instrumental gaps / outro = the song's own loop (the first verse lines' chords and lengths).
import { sim } from './lib.mjs'
import { segment } from './v4.mjs'
import { fitTempo, fitTempo2 } from './steady.mjs'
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
export function sungLines(units, lrc, hint, duration, MODE = "words", FORCE = null) {
  const real = lrc.filter((l) => l.text), times = real.map((l) => l.t)
  const f = FORCE || (globalThis.TEMPO2 ? fitTempo2(times, hint) : fitTempo(times, hint)), spb = 60 / f.bpm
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
      const whole = sim(u.lyric, l.text) - (u.n - 1) * 0.02, near = (u.row >= pos - 1 && u.row <= pos + 3 ? 0.05 : 0) + (u.row >= pos && u.row <= pos + 2 ? (globalThis.SEQ ?? 0.06) * (3 - (u.row - pos)) / 3 : 0)
      if (whole + near > bs) { bs = whole + near; best = ui; bc = u.chords }
      if (whole < 0.8) { const sg = segment(u, l.text, null); if (sg && sg.sc + near > bs) { bs = sg.sc + near; best = ui; bc = sg.chords.filter((c) => c.chord) } }
    })
    let chords = last, own = false
    if (best != null && bs >= 0.5) { sec = lines[best].section || sec; chords = bc; own = true; pos = lines[best].row + (bc === lines[best].chords ? lines[best].n : 0) }
    last = chords
    return { start: beatOf(l.t), raw: (l.t - f.offset) / spb, chords: chords.map((c) => ({ ...c })), sec, own }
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
  return { sung, f, spb, real }
}
