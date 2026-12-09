// Demo "best versions" for every demo song: hand-written parts + chord loops + strum feel (specs.mjs),
// timed to the real record: speed from the record's audio (or the lyric times), each part placed where its first
// sung line starts (synced lyric TIMES – the words are used only here, in memory, to find repeated lines = chorus).
// Output: numbers + chord names only. Prints a check per song.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
const { lrcLines, sim, pageUnits } = await import('../playtest/lib.mjs')
const { sungLines } = await import('../playtest/sung.mjs')
const { fitTempo2 } = await import('../playtest/steady.mjs')
const { chordShapes } = await import('../playtest/diagrams-node.mjs')
const { SPECS, NEW_STRUMS } = await import('./specs.mjs?' + Date.now())
// (8 Dec) the push (from the Wonderwall lesson): a strum that ends on an up-stroke moves to the new chord on that up-stroke
const pushOf = (spec) => spec.push ?? /U$/.test(NEW_STRUMS[spec.strum]?.s || '')
const A = '../auto/cache/'
const g = JSON.parse(readFileSync('gather.json')), sum = JSON.parse(readFileSync('summary.json'))
const OPEN = [40, 45, 50, 55, 59, 64]
const midi = (s) => s.frets.map((f, i) => (f < 0 ? null : OPEN[i] + (f === 0 ? 0 : f + s.baseFret - 1)))
const only = process.argv[2] === 'variants' ? null : process.argv[2]
const VARIANTS = process.argv[2] === 'variants'
// (8 Dec) loop variants picked by the audio check (choice.json: { song: { Verse: 'double' | 'half' | 'rot1' | 'rot2' } })
const CHOICE = existsSync('choice.json') ? JSON.parse(readFileSync('choice.json')) : {}
const VAR = {
  orig: (l) => l,
  double: (l) => l.map(([c, b]) => [c, b * 2]),
  half: (l) => (l.every(([, b]) => b >= 2 && b % 2 === 0) ? l.map(([c, b]) => [c, b / 2]) : null),
  rot1: (l) => (l.length > 1 ? [...l.slice(1), l[0]] : null),
  rot2: (l) => (l.length > 2 ? [...l.slice(2), ...l.slice(0, 2)] : null),
}
const withLoops = (spec, over) => ({ ...spec, loops: Object.fromEntries(Object.entries(spec.loops).map(([n, l]) => [n, over[n] ? VAR[over[n]](l) || l : l])) })

function lrcOf(r) {
  if (r.k) { const L = JSON.parse(readFileSync(A + 'lrc/' + r.k + '.json')); return { lrc: L.lrc, dur: L.duration } }
  const k = 'd' + createHash('md5').update(r.key).digest('hex').slice(0, 15); const x = JSON.parse(readFileSync('dl/' + k + '.json'))
  return { lrc: x.lrc, dur: x.lrcDuration || x.dz?.duration }
}
const loopFill = (loop, beats, label) => {
  const out = []; let b = 0, i = 0
  while (b < beats) { const [c, n] = loop[i % loop.length]; const take = Math.min(n, beats - b); out.push([c, take, label]); b += take; i++ }
  return out
}

const result = {}, report = [], variants = {}
for (const r of g) {
  const spec0 = SPECS[r.key]; if (!spec0 || (only && !r.key.includes(only))) continue
  const runs = VARIANTS && !spec0.fixed ? [{}].concat(['Verse', 'Chorus', 'Bridge', 'Intro'].filter((n) => spec0.loops[n]).flatMap((n) => ['double', 'half', 'rot1', 'rot2'].filter((v) => VAR[v](spec0.loops[n])).map((v) => ({ [n]: v })))) : [CHOICE[r.key] || {}]
  for (const over of runs) {
  const OVR = process.env.OVR ? JSON.parse(process.env.OVR) : {}
  const spec = withLoops(OVR[r.key.split('|')[0]] ? { ...spec0, bpm: OVR[r.key.split('|')[0]], force: 1 } : spec0, over), vname = Object.entries(over).map(([a, b]) => a + ':' + b).join(',') || 'orig'
  const s = sum[r.key], { lrc, dur: lrcDur } = lrcOf(r)
  const L = lrcLines(lrc).filter((l) => l.text && !/^[\s♪….-]*$/.test(l.text))
  const dur = spec.duration || lrcDur || s.dz.dur
  const audio = s.audio?.audio_bpm, hint = spec.bpm || audio || (s.dz.bpm || 0)
  let bpm, offset, fitBpm = null
  if (L.length >= 6) {
    const f = fitTempo2(L.map((l) => l.t), hint); fitBpm = f.bpm
    // the record's audio speed when it agrees with the lyric times (the ear test: the audio is the better clock)
    const base = spec.bpm || audio
    const near = spec.force ? spec.bpm : base ? [base, base / 2, base * 2].find((b) => Math.abs(b - f.bpm) / f.bpm < 0.03) : null
    bpm = near || f.bpm
  } else bpm = hint
  if (spec.halve) bpm /= 2
  const bar = 240 / bpm
  if (spec.fixed) { // no synced lyrics: the parts in a fixed order, no "singing starts" tap
    const tl = spec.fixed.flatMap(([lab, bars]) => loopFill(spec.loops[lab.replace(/ \d+$/, '')] || spec.loops.Verse, bars * 4, lab))
    if (spec.endChord) tl.push([spec.endChord, 4, 'Outro'])
    const shapes = {}; for (const [c] of tl) if (!shapes[c]) { const sh = chordShapes(c)[0]; if (sh) shapes[c] = midi(sh) }
    result[r.key] = { bpm: +bpm.toFixed(2), capo: spec.capo || 0, keyNote: spec.keyNote || '', strum: spec.strum, pick: spec.pick || 'arp', kind: spec.kind || 'strum', patBy: spec.patBy || {}, push: false, sing: null, shapes, tl }
    report.push({ key: r.key, bpm: +bpm.toFixed(2), audio, fit: null, off: 0, parts: 'fixed (no synced lyrics)', maxRes: null, len: Math.round(tl.reduce((a, x) => a + x[1], 0) * 60 / bpm), dur: Math.round(dur || 0), miss: [], extra: [] })
    continue
  }
  // 1) each sung line → its chords on the chord page (sungLines) → which hand loop it is (Verse / Chorus / Bridge)
  const html = r.k ? readFileSync(A + 'page/' + r.k + '.html', 'utf8') : readFileSync('dl/d' + createHash('md5').update(r.key).digest('hex').slice(0, 15) + '.html', 'utf8')
  const allL = lrcLines(lrc).filter((l) => l.text)
  const { sung } = sungLines(pageUnits(html), allL, bpm, dur, 'even', null)
  const keep = allL.map((l) => !/^[\s♪….-]*$/.test(l.text))
  const rep = L.map((l, i) => L.some((m, j) => j !== i && Math.abs(j - i) > 1 && sim(l.text, m.text) >= 0.7))
  const sungOf = sung.filter((_, i) => keep[i])
  const names = Object.keys(spec.loops).filter((k) => !['Intro', 'Solo', 'Outro'].includes(k))
  const root = (c) => (/^[A-G][#b]?m?(?!aj)/.exec(c) || [c])[0]
  const setOf = (cs) => new Set(cs.map(root))
  const lineName = L.map((l, i) => {
    if (names.length === 1) return names[0]
    const have = setOf((sungOf[i]?.own ? sungOf[i].chords : []).map((c) => c.chord))
    let best = null, bs = -1
    for (const n of names) { const ls = setOf(spec.loops[n].map((x) => x[0])); let inter = 0; for (const c of have) if (ls.has(c)) inter++; const sc = have.size ? inter / new Set([...have, ...ls]).size : 0; const tie = (n === 'Chorus') === rep[i] ? 0.01 : 0; if (sc + tie > bs) { bs = sc + tie; best = n } }
    return best
  })
  // smooth: a single line that differs from both neighbours takes their name
  for (let i = 1; i + 1 < L.length; i++) if (lineName[i] !== lineName[i - 1] && lineName[i - 1] === lineName[i + 1]) lineName[i] = lineName[i - 1]
  const sp = L.slice(1).map((l, i) => l.t - L[i].t).sort((a, b) => a - b), med = sp[Math.floor(sp.length / 2)] || bar
  const blocks = []
  L.forEach((l, i) => {
    const gap = i ? l.t - L[i - 1].t : 0, b = blocks[blocks.length - 1]
    const split = names.length > 1 ? lineName[i] !== b?.name : (rep[i] !== b?.rep0 && i + 1 < L.length && rep[i + 1] === rep[i] && b?.n >= 3)
    if (!b || gap > Math.max(med * 1.7, bar * 1.5) || split) blocks.push({ t: l.t, last: l.t, n: 1, name: lineName[i], rep0: rep[i], reps: +rep[i] })
    else { b.last = l.t; b.n++; b.reps += +rep[i] }
  })
  // labels: a one-loop song names its parts by repeated lines (chorus) – short blocks join the one before
  for (let i = blocks.length - 1; i > 0; i--) if (names.length === 1 && blocks[i].n < 3 && blocks[i].t - blocks[i - 1].last < Math.max(med * 1.7, bar * 1.5)) { blocks[i - 1].last = blocks[i].last; blocks[i - 1].n += blocks[i].n; blocks[i - 1].reps += blocks[i].reps; blocks.splice(i, 1) }
  let nv = 0, prevName = null
  blocks.forEach((b, i) => {
    if (spec.parts?.[i]) { b.label = spec.parts[i]; return }
    const nm = names.length > 1 ? b.name : (b.reps / b.n >= 0.5 ? 'Chorus' : 'Verse')
    if (nm === 'Verse') { if (prevName !== 'Verse') nv++; b.label = 'Verse ' + nv } else b.label = nm
    b.loopName = names.length > 1 ? b.name : 'Verse'
    prevName = nm
  })
  // 2) the grid: offset so that the parts start on bar lines (least squares, speed fixed)
  let off = (blocks[0]?.t ?? 0) - Math.round((blocks[0]?.t ?? 0) / bar) * bar
  for (let it = 0; it < 3; it++) { const d = blocks.map((b) => { const x = (b.t - off) / bar; return (x - Math.round(x)) * bar }); off += d.reduce((a, x) => a + x, 0) / Math.max(1, d.length) }
  while (off > 0.05) off -= bar
  while (off < -bar / 2) off += bar
  const barOf = (t) => Math.round((t - off) / bar)
  const res = blocks.map((b) => +((b.t - off) / bar - barOf(b.t)).toFixed(2) * bar)
  // 3) the timeline
  const loopOf = (b) => spec.loops[b.loopName || b.label.replace(/ \d+$/, '')] || spec.loops.Verse
  const tl = []
  const introBars = spec.introBars ?? Math.max(0, barOf(blocks[0]?.t ?? 0))
  if (introBars) tl.push(...loopFill(spec.loops.Intro || spec.loops.Verse, introBars * 4, 'Intro'))
  let atBar = introBars
  blocks.forEach((b, i) => {
    const start = barOf(b.t), next = blocks[i + 1] ? barOf(blocks[i + 1].t) : null
    if (start > atBar) tl.push(...loopFill(spec.loops.Solo || spec.loops.Intro || spec.loops.Verse, (start - atBar) * 4, spec.gapName || 'Instrumental'))
    const loop = loopOf(b), loopBars = loop.reduce((a, x) => a + x[1], 0) / 4
    // the sung part: from its first line to after its last line (rounded up to whole loops); the rest = instrumental
    let sungBars = Math.ceil(((b.last - b.t) + Math.min(med, bar * 2)) / bar / loopBars - 0.15) * loopBars
    const room = next != null ? next - start : sungBars
    if (next != null && room - sungBars < Math.max(2, loopBars)) sungBars = room
    sungBars = Math.max(1, Math.min(sungBars, room))
    tl.push(...loopFill(loop, sungBars * 4, b.label)); atBar = start + sungBars
  })
  const endBars = spec.outroBars ?? Math.max(1, Math.min(40, Math.round((dur - (off + atBar * bar)) / bar)))
  if (endBars > 0) tl.push(...loopFill(spec.loops.Outro || spec.loops.Intro || spec.loops.Chorus || spec.loops.Verse, endBars * 4, 'Outro'))
  if (spec.endChord) tl.push([spec.endChord, 4, 'Outro'])
  // 4) shapes for every chord (the app's own chord diagrams)
  const shapes = {}, miss = []
  for (const [c] of tl) if (!shapes[c]) { const sh = chordShapes(c)[0]; if (sh) shapes[c] = midi(sh); else miss.push(c) }
  const sing = blocks.length ? +((blocks[0].t - off) / (bar / 4)).toFixed(2) : null
  if (VARIANTS) { (variants[r.key] ||= []).push({ v: vname, bpm: +bpm.toFixed(2), capo: spec.capo || 0, tl: tl.map(([c, b]) => [c, b]) }); continue }
  result[r.key] = { bpm: +bpm.toFixed(2), capo: spec.capo || 0, keyNote: spec.keyNote || '', strum: spec.strum, pick: spec.pick || 'arp', kind: spec.kind || 'strum', patBy: spec.patBy || {}, push: pushOf(spec), sing, shapes, tl }
  const total = tl.reduce((a, x) => a + x[1], 0) * 60 / bpm
  const songChords = new Set(JSON.parse(readFileSync('/Users/sheermanor/Desktop/Sheer P/Music Practice App/app/src/demo/demo-data.json')).autoChords.songs.find((d) => d.title + '|' + d.artist === r.key).chords)
  const extra = [...new Set(tl.map((x) => x[0]))].filter((c) => !songChords.has(c))
  report.push({ key: r.key, bpm: +bpm.toFixed(2), audio, fit: fitBpm && +fitBpm.toFixed(2), off: +off.toFixed(2), parts: blocks.map((b) => b.label + '@' + b.t.toFixed(0) + '(' + b.n + ')').join(' '), maxRes: res.length ? +Math.max(...res.map(Math.abs)).toFixed(2) : null, len: Math.round(total), dur: Math.round(dur || 0), miss, extra })
  }
}
if (VARIANTS) { writeFileSync('variants.json', JSON.stringify(variants)); console.log('variants', Object.values(variants).reduce((a, x) => a + x.length, 0)); process.exit(0) }
const prev = existsSync('out.json') ? JSON.parse(readFileSync('out.json')) : {}
writeFileSync('out.json', JSON.stringify({ ...prev, ...result }))
for (const x of report) console.log(`${x.key}\n   bpm ${x.bpm} (audio ${x.audio}, lyric fit ${x.fit}) start ${x.off}s | worst part start off by ${x.maxRes}s | length ${x.len}s vs record ${x.dur}s${x.miss.length ? ' | NO SHAPE ' + x.miss : ''}${x.extra.length ? ' | not on song page: ' + x.extra : ''}\n   ${x.parts}`)
