import { readFileSync, writeFileSync } from 'node:fs'
import { pageUnits, lrcLines, sim } from './lib.mjs'
import { score } from './score.mjs'
const data = JSON.parse(readFileSync('data.json'))
const BPM = { 'Let It Be': 69, Wonderwall: 87 } // by hand for the test (no/odd Deezer value)
const pickBars = (raw) => [1, 2, 4].reduce((a, b) => (Math.abs(b - raw) < Math.abs(a - raw) ? b : a))

// v2: page order; each lyric line 1/2/4 bars from its LRC length (what the test page plays now)
function v2(units, lrc, bpm) {
  let k = 0
  for (const u of units.filter((u) => u.kind === 'line')) {
    let best = -1, bs = 0
    for (let j = k; j < Math.min(k + 6, lrc.length); j++) { const v = sim(u.lyric, lrc[j].text); if (v > bs) { bs = v; best = j } }
    if (best >= 0 && bs >= 0.5) { const nx = lrc.slice(best + 1).find((l) => l.text); u.li = best; u.dur = nx ? nx.t - lrc[best].t : null; k = best + 1 } else { u.li = null; u.dur = null }
  }
  const tl = []
  for (const u of units) {
    if (u.kind === 'bar') { tl.push({ chord: u.chord, beats: u.beats }); continue }
    const n = u.chords.length
    let bars = pickBars(u.dur ? (u.dur * bpm) / 240 : n)
    if (bars * 2 < n) bars = Math.ceil(n / 2)
    u.chords.forEach((c, i) => tl.push({ chord: c.chord, beats: (bars * 4) / n, line: i === 0 ? u.li : null }))
  }
  return tl
}

// v3: the REAL song leads. Every synced line (in the song's order, repeats included) gets the chords of the page line
// with the same words. Its length = the real time to the next line, in whole beats. Before the first line = the intro
// bars from the page; long gaps (instrumental) = the line's last chord goes on.
function v3(units, lrc, bpm) {
  const lines = units.filter((u) => u.kind === 'line')
  const intro = []
  for (const u of units) { if (u.kind === 'line') break; intro.push(u) }
  const beat = 60 / bpm
  const tl = []
  const real = lrc.filter((l) => l.text)
  // intro: fill the real time before the first line with the page's intro bars (repeated if needed)
  const introBeats = real.length ? Math.round(real[0].t / beat) : 0
  let filled = 0, i = 0
  const introSrc = intro.length ? intro : [{ chord: lines[0]?.chords[0]?.chord || 'C', beats: 4 }]
  while (filled + 1e-9 < introBeats) { const u = introSrc[i++ % introSrc.length]; const b = Math.min(u.beats, introBeats - filled); tl.push({ chord: u.chord, beats: b }); filled += b }
  let lastChords = lines[0]?.chords || [{ chord: 'C', frac: 0 }], pos = 0
  real.forEach((l, li) => {
    // the page line with the same words (best match anywhere; prefer the next one in page order)
    let best = null, bs = 0
    lines.forEach((u, ui) => { const v = sim(u.lyric, l.text) + (ui >= pos && ui <= pos + 3 ? 0.05 : 0); if (v > bs) { bs = v; best = ui } })
    let chords = lastChords
    if (best != null && bs >= 0.5) { chords = lines[best].chords; pos = best + 1 }
    const end = li + 1 < real.length ? real[li + 1].t : l.t + 4 * 4 * beat
    const startBeat = filled, endBeat = Math.round(end / beat)
    const len = Math.max(1, endBeat - startBeat)
    // chords inside the line: at their place on the line, rounded to whole beats; the sung part is ~ the first 2 bars
    const sung = Math.min(len, 8)
    let marks = chords.map((c) => Math.round(c.frac * sung))
    marks[0] = 0
    marks = marks.map((m, k) => Math.max(m, k ? marks[k - 1] + 1 : 0)).map((m) => Math.min(m, len - 1))
    chords.forEach((c, k) => { const b = (k + 1 < chords.length ? marks[k + 1] : len) - marks[k]; if (b > 0) tl.push({ chord: c.chord, beats: b, line: k === 0 ? lrc.indexOf(l) : null }) })
    filled = startBeat + len
    lastChords = chords
  })
  return tl
}

export { v2, v3 }
const out = {}
if (!process.env.LIB) for (const s of Object.values(data)) {
  const html = readFileSync(s.page, 'utf8')
  let bpm = BPM[s.title] || s.bpm || 90; if (bpm > 170) bpm /= 2
  const lrc = lrcLines(s.lrc)
  if (!lrc.length) { console.log(s.title.padEnd(20), 'no synced lyrics – skip'); continue }
  const a = score(v2(pageUnits(html), lrc, bpm), bpm, lrc, s.duration)
  const tl3 = v3(pageUnits(html), lrc, bpm)
  const b = score(tl3, bpm, lrc, s.duration)
  out[s.title] = { v2: a, v3: b }
  console.log(s.title.padEnd(20), 'v2 err', String(a.meanErr).padStart(5), 's (max', a.maxErr + ') len', a.length, '| v3 err', String(b.meanErr).padStart(5), 's (max', b.maxErr + ') len', b.length, '| real', s.duration)
}
writeFileSync('compare-out.json', JSON.stringify(out, null, 1))
