// Wonderwall: a hand-built arrangement from the lesson chart (Lauren Bateman) + Hooktheory (87 BPM, 4/4, F# minor = capo 2),
// measured against the real recording's line times (LRCLIB synced lyrics).
import { readFileSync, writeFileSync } from 'node:fs'
import { lrcLines } from './lib.mjs'
const cyc = (sec) => [['Em7', 2, sec], ['G', 2, sec], ['Dsus4', 2, sec], ['A7sus4', 2, sec]] // 2 bars
const cho = (sec) => [['Cadd9', 2, sec], ['Em7', 2, sec], ['G', 2, sec], ['Em7', 2, sec]] // 2 bars
const rep = (n, f, sec) => Array.from({ length: n }, () => f(sec)).flat()
const pre = (sec) => [
  ['Cadd9', 2, sec], ['Dsus4', 2, sec], ['Em7', 4, sec],
  ['Cadd9', 2, sec], ['Dsus4', 2, sec], ['Em7', 4, sec],
  ['Cadd9', 2, sec], ['Dsus4', 2, sec], ['G', 1, sec], ['G/F#', 1, sec], ['Em7', 2, sec],
  ['A7sus4', 8, sec],
]
export function arrangement(postBeats = 8) {
  const post = [['G', 2, 'Post-chorus (2/4 bar)'], ['A7sus4', postBeats - 2, 'Post-chorus (2/4 bar)']]
  return [
    ...rep(4, cyc, 'Intro'), ...rep(4, cyc, 'Verse 1'), ...rep(4, cyc, 'Verse 2'), ...pre('Pre-chorus'), ...rep(4, cho, 'Chorus'), ...post,
    ...rep(4, cyc, 'Verse 3'), ...pre('Pre-chorus'), ...rep(4, cho, 'Chorus'), ...rep(4, cho, 'Chorus'), ...rep(4, cho, 'Chorus'),
    ...rep(6, cho, 'Outro'), ['Em7', 4, 'Outro'],
  ]
}
// Where each sung line starts, in beats from the start of its section (from the chart: a line = 2 bars)
const ANCHORS = [['Verse 1', [0, 8, 16]], ['Verse 2', [0, 8, 16]], ['Pre-chorus', [0, 8, 16]], ['Chorus', [0, 6, 14, 22]], ['Verse 3', [0, 8, 16]], ['Pre-chorus', [0, 8, 16]], ['Chorus', [0, 6, 14, 22]], ['Chorus', [0, 6, 14, 22]], ['Chorus', [0, 6, 14, 22]]]
function anchorBeats(tl) {
  const starts = []; let b = 0, last = null
  tl.forEach(([, beats, sec]) => { if (sec !== last) starts.push([sec, b]); last = sec; b += beats })
  const out = []; let k = 0
  for (const [sec, offs] of ANCHORS) { while (k < starts.length && starts[k][0] !== sec) k++; if (k < starts.length) { offs.forEach((o) => out.push(starts[k][1] + o)); k++ } }
  return out
}
const data = JSON.parse(readFileSync('data.json')).Wonderwall
const real = lrcLines(data.lrc).filter((l) => l.text && !/^\(/.test(l.text)).map((l) => l.t)
// the real sung-line starts that the chart's anchors stand for (first 31 lines; the outro "saves me" repeats are left out)
const realA = real.slice(0, 31)
function fit(tl) {
  const a = anchorBeats(tl).slice(0, realA.length)
  // least squares: time = offset + beat * secPerBeat
  const n = a.length, mx = a.reduce((s, x) => s + x, 0) / n, my = realA.slice(0, n).reduce((s, x) => s + x, 0) / n
  let sxy = 0, sxx = 0; a.forEach((x, i) => { sxy += (x - mx) * (realA[i] - my); sxx += (x - mx) ** 2 })
  const spb = sxy / sxx, off = my - spb * mx
  const err = a.map((x, i) => Math.abs(off + x * spb - realA[i]))
  return { bpm: +(60 / spb).toFixed(2), offset: +off.toFixed(2), mean: +(err.reduce((s, x) => s + x, 0) / n).toFixed(2), max: +Math.max(...err).toFixed(2), n, err }
}
for (const p of [4, 6, 8, 10]) { const r = fit(arrangement(p)); console.log('post-chorus', p, 'beats →', 'bpm', r.bpm, 'start', r.offset + 's', 'mean err', r.mean + 's', 'max', r.max + 's') }
const best = [4, 6, 8, 10].map((p) => [p, fit(arrangement(p))]).sort((a, b) => a[1].mean - b[1].mean)[0]
const tl = arrangement(best[0]), r = best[1]
const total = tl.reduce((s, x) => s + x[1], 0) * 60 / r.bpm + r.offset
console.log('BEST post', best[0], '| bpm', r.bpm, '| line error mean', r.mean, 'max', r.max, '| length', Math.round(total) + 's (record 4:18 = 258s)')
console.log('errors per line:', r.err.map((e) => e.toFixed(1)).join(' '))
writeFileSync('wonderwall-ref.json', JSON.stringify({ tl, bpm: r.bpm, offset: r.offset, mean: r.mean, max: r.max }))
