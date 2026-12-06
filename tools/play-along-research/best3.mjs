// "Best version" arrangements for 3 songs: lesson charts + song structure, each fitted to the real record's line times.
import { writeFileSync } from 'node:fs'
const S = (name, chords, n = 1) => Array.from({ length: n }, () => chords.map(([c, b]) => [c, b, name])).flat()
// fit: anchors = [[section name, which time it appears (0 = first), beat inside section, real seconds]]
function fit(tl, anchors) {
  const starts = {}; let b = 0, last = null
  tl.forEach(([, beats, sec]) => { if (sec !== last) (starts[sec] ||= []).push(b); last = sec; b += beats })
  const pts = anchors.map(([sec, k, off, t]) => [starts[sec]?.[k] + off, t]).filter(([x]) => Number.isFinite(x))
  const n = pts.length, mx = pts.reduce((s, p) => s + p[0], 0) / n, my = pts.reduce((s, p) => s + p[1], 0) / n
  let sxy = 0, sxx = 0; pts.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2 })
  const spb = sxy / sxx, off = my - spb * mx, err = pts.map(([x, y]) => Math.abs(off + x * spb - y))
  return { res: pts.map(([x, y]) => +(off + x * spb - y).toFixed(1)).join(' '), bpm: +(60 / spb).toFixed(2), offset: +off.toFixed(2), mean: +(err.reduce((s, e) => s + e, 0) / n).toFixed(2), max: +Math.max(...err).toFixed(2), n, length: Math.round(off + b * spb) }
}
const SONGS = {}

// ---------- Riptide (Vance Joy): Am(2) G(2) C(4); verse strum "D DU UDU", chorus "D xU UDU", bridge has the F ----------
{
  const amgc = [['Am', 2], ['G', 2], ['C', 4]]
  const bridge = (inst) => [...S('Bridge', amgc, 3), ...S('Bridge', [['Am', 2], ['G', 2], ['F', 4]]), ...(inst ? S('Bridge', amgc, 2) : [])]
  const make = (preBars, instBars, bridgeTail) => [
    ...S('Intro', amgc, 2), ...S('Verse 1', amgc, 4), ...S('Pre-chorus', amgc, preBars / 2), ...S('Chorus', amgc, 4),
    ...S('Verse 2', amgc, 4), ...S('Pre-chorus', amgc, preBars / 2), ...S('Chorus', amgc, 4), ...S('Interlude', amgc, instBars / 2),
    ...bridge(bridgeTail), ...S('Chorus', amgc, 4), ...S('Chorus', amgc, 4), ...S('Chorus', amgc, 4), ...S('Ending', amgc, 1), ['C', 4, 'Ending'],
  ]
  const A = [['Verse 1', 0, 0, 9.9], ['Verse 1', 0, 8, 14.7], ['Verse 1', 0, 16, 19.4], ['Verse 1', 0, 24, 24.2], ['Pre-chorus', 0, 0, 29.0], ['Chorus', 0, 0, 39.0], ['Chorus', 0, 16, 47.9],
    ['Verse 2', 0, 0, 57.7], ['Verse 2', 0, 8, 62.0], ['Verse 2', 0, 16, 67.0], ['Verse 2', 0, 24, 71.4], ['Pre-chorus', 1, 0, 76.5], ['Chorus', 1, 0, 86.3], ['Chorus', 1, 16, 95.3],
    ['Bridge', 0, 0, 110.1], ['Bridge', 0, 8, 114.4], ['Bridge', 0, 16, 118.8], ['Bridge', 0, 24, 123.2], ['Bridge', 0, 32, 127.6],
    ['Chorus', 2, 0, 137.4], ['Chorus', 2, 16, 146.4], ['Chorus', 3, 0, 155.7], ['Chorus', 3, 16, 165.1], ['Chorus', 4, 0, 174.4], ['Chorus', 4, 16, 183.8], ['Ending', 0, 0, 192.3]]
  let best = null
  for (const pre of [4, 6]) for (const inst of [0, 2, 4]) for (const tail of [false, true]) {
    const tl = make(pre, inst, tail), r = fit(tl, A); console.log('Riptide pre', pre, 'interlude', inst, 'bridge+2', tail, '→', r.bpm, 'bpm, err', r.mean, 'max', r.max, 'len', r.length)
    if (!best || r.mean < best.r.mean) best = { tl, r, v: { pre, inst, tail } }
  }
  SONGS.Riptide = best
}

// ---------- Let It Be (Beatles): 2 chords a bar; verse C G Am F | C G F C; chorus Am G F C | C G F C; turnaround F C/E Dm C | Bb F/A G F C ----------
{
  const vh = [['C', 2], ['G', 2], ['Am', 2], ['F', 2], ['C', 2], ['G', 2], ['F', 2], ['C', 2]] // 2 bars
  const ch = [['Am', 2], ['G', 2], ['F', 2], ['C', 2], ['C', 2], ['G', 2], ['F', 2], ['C', 2]] // 2 bars
  const turn = (name) => S(name, [['F', 1], ['C/E', 1], ['Dm', 1], ['C', 1], ['Bb', 1], ['F/A', 1], ['G', 1], ['F', 0.5], ['C', 0.5]])
  // vh = 4 bars (one half of a verse), ch = 4 bars (one chorus)
  const make = (introN, ch1extra, soloN, soloTurn2, soloEnd, lastIn) => [
    ...S('Intro', vh, introN), ...S('Verse 1', vh, 2), ...S('Chorus', ch), ...(ch1extra ? turn('Chorus') : []),
    ...S('Verse 2', vh, 2), ...S('Chorus', ch), ...S('Chorus ', ch), ...(soloTurn2 ? turn('Solo') : []), ...S('Solo', vh, soloN), ...S('Solo', soloEnd),
    ...S('Chorus', ch), ...S('Verse 3', vh, 2), ...S('Chorus', ch), ...S('Chorus ', ch), ...S('Chorus ', lastIn), ...S('Chorus', ch), ...turn('Ending'), ['C', 4, 'Ending'],
  ]
  const A = [['Verse 1', 0, 0, 12.7], ['Verse 1', 0, 8, 20.0], ['Verse 1', 0, 16, 26.0], ['Verse 1', 0, 24, 32.7], ['Chorus', 0, 0, 38.1], ['Chorus', 0, 8, 45.6],
    ['Verse 2', 0, 0, 52.6], ['Verse 2', 0, 8, 58.8], ['Verse 2', 0, 16, 65.1], ['Verse 2', 0, 24, 71.9], ['Chorus', 1, 0, 77.6], ['Chorus ', 0, 0, 91.1],
    ['Chorus', 2, 0, 146.7], ['Verse 3', 0, 0, 161.0], ['Verse 3', 0, 8, 168.4], ['Verse 3', 0, 16, 174.8], ['Verse 3', 0, 24, 182.4], ['Chorus', 3, 0, 188.3], ['Chorus ', 1, 0, 202.4], ['Chorus', 4, 0, 217.3]]
  let best = null
  const ENDS = { none: [], 'F C': [['F', 2], ['C', 2]], 'F C 2 bars': [['F', 4], ['C', 4]] }
  const INS = { none: [], 'F 2 beats': [['F', 2]], 'F C': [['F', 2], ['C', 2]] }
  for (const intro of [1]) for (const ex of [false]) for (const sv of [2, 3]) for (const t2 of [false, true]) for (const [en, e] of Object.entries(ENDS)) for (const [li, l] of Object.entries(INS)) {
    const tl = make(intro, ex, sv, t2, e, l), r = fit(tl, A); console.log('Let It Be intro bars', intro * 4, 'turn after ch1', ex, 'solo bars', sv * 4, 'turn before solo', t2, 'solo end', en, 'before last chorus', li, '→', r.bpm, 'bpm, err', r.mean, 'max', r.max, 'len', r.length, 'start', r.offset)
    if (!best || r.mean + r.max * 0.2 < best.r.mean + best.r.max * 0.2) best = { tl, r, v: { soloBars: sv * 4, turnBeforeSolo: t2, soloEnd: en, beforeLast: li } }
  }
  SONGS['Let It Be'] = best
}

// ---------- Stand by Me (Ben E. King): A(2 bars) F#m(2) D(1) E(1) A(2) = 8 bars, everywhere ----------
{
  const prog = [['A', 8], ['F#m', 8], ['D', 4], ['E', 4], ['A', 8]]
  const make = (instBars, endCh) => [
    ...S('Intro (bass line)', prog), ...S('Verse 1', prog, 2), ...S('Chorus', prog), ...S('Verse 2', prog, 2), ...S('Chorus', prog),
    ...S('Strings solo', prog, instBars / 8), ...S('Chorus', prog), ...S('Chorus ', prog, endCh),
  ]
  const A = [['Verse 1', 0, 0, 15.1], ['Verse 1', 0, 16, 24.4], ['Verse 1', 0, 32, 32.8], ['Verse 1', 0, 48, 40.5], ['Chorus', 0, 0, 47.1], ['Chorus', 0, 16, 56.0],
    ['Verse 2', 0, 0, 64.9], ['Verse 2', 0, 16, 72.7], ['Verse 2', 0, 32, 80.5], ['Verse 2', 0, 48, 88.4], ['Chorus', 1, 0, 94.8], ['Chorus', 1, 16, 104.8],
    ['Chorus', 2, 0, 143.9], ['Chorus', 2, 16, 152.4], ['Chorus ', 0, 0, 159.7]]
  let best = null
  for (const inst of [8, 16]) for (const e of [1]) {
    const tl = make(inst, e), r = fit(tl, A); console.log('Stand by Me solo bars', inst, '→', r.bpm, 'bpm, err', r.mean, 'max', r.max, 'len', r.length, 'start', r.offset)
    if (!best || r.mean < best.r.mean) best = { tl, r, v: { inst } }
  }
  SONGS['Stand by Me'] = best
}
for (const [k, s] of Object.entries(SONGS)) console.log('BEST', k, JSON.stringify(s.v), s.r)
writeFileSync('best3.json', JSON.stringify(Object.fromEntries(Object.entries(SONGS).map(([k, s]) => [k, { tl: s.tl, ...s.r, variant: s.v }]))))
