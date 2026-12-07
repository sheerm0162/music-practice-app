// (v13) Steady loops per song part. The chord page names the parts (Verse / Chorus / Bridge…). For each part: its loop
// (the chord cycle that repeats in the page), the loop's length from the real time its sung lines take (snapped to whole
// bars), each chord's length from where the chords sit in the words (on half bars, 1/2/4 preferred). Each part is then
// played as a steady loop from its first sung line to the next part. Intro = the first loop before; outro = the last after.
import { sungLines } from './sung.mjs'
const snd = (c) => { const m = /^([A-G][#b]?)(m(?!aj))?/.exec(c || ''); return m ? m[1] + (m[2] || '') : c }
export function v13(units, lrc, hint, duration, o = {}) {
  const { sung, f, spb, real } = sungLines(units, lrc, hint, duration, 'even', o.force || null)
  const nw = real.map((l) => (l.text.match(/[A-Za-zא-ת']+/g) || []).length || 1)
  const spans = sung.map((s, i) => (i + 1 < sung.length ? sung[i + 1].start - s.start : 8))
  const typical = [...spans].sort((a, b) => a - b)[Math.floor(spans.length / 2)] || 8
  const rates = spans.map((L, i) => L / nw[i]).filter((x) => x > 0).sort((a, b) => a - b)
  const perWord = rates[Math.floor(rates.length * 0.25)] || 0.6
  const G = o.grid || 4
  const label = (s) => (o.noLabels ? 'Verse' : (s.sec || 'Verse').replace(/\s*\d+$/, '').replace(/^(Pre)[- ]?chorus/i, 'Pre-Chorus'))
  // 1) part instances: runs of sung lines with the same part name
  const inst = []
  sung.forEach((s, i) => {
    const L = o.labelOf ? o.labelOf(i) : label(s)
    if (!inst.length || inst[inst.length - 1].L !== L) inst.push({ L, lines: [] })
    inst[inst.length - 1].lines.push(i)
  })
  inst.forEach((p, k) => {
    p.start = Math.round(sung[p.lines[0]].start / G) * G
    p.seq = []
    for (const i of p.lines) {
      const S = Math.max(2, Math.min(spans[i] > typical * 2 ? typical : spans[i], nw[i] * perWord))
      const cs = sung[i].chords
      for (const [ci, c] of cs.entries()) { if (o.passing && ci + 1 < cs.length && cs[ci + 1].frac - c.frac < o.passing) continue; const b = sung[i].start + c.frac * S; if (p.seq.length && snd(p.seq[p.seq.length - 1].c) === snd(c.chord)) continue; p.seq.push({ c: c.chord, b }) }
    }
  })
  inst.forEach((p, k) => { p.end = k + 1 < inst.length ? inst[k + 1].start : null })
  // 2) each part name's loop
  const loops = {}, coverage = {}
  for (const L of new Set(inst.map((p) => p.L))) {
    const ps = inst.filter((p) => p.L === L && p.seq.length)
    if (!ps.length) continue
    // the loop = the chord cycle (2–8 chords) that covers most of the part's chords, a short one wins a near tie
    const seqs = ps.map((x) => x.seq.map((y) => snd(y.c)))
    const total = seqs.reduce((a, q) => a + q.length, 0)
    let best = null
    for (let p = 1; p <= 8; p++) {
      const cands = new Map()
      for (const q of seqs) for (let i = 0; i + p <= q.length; i++) { const g = q.slice(i, i + p); if (new Set(g).size < Math.min(p, 2) && p > 1) continue; const k = g.join(' '); if (!cands.has(k)) cands.set(k, g) }
      for (const [k, g] of cands) {
        let cov = 0
        for (const q of seqs) { for (let i = 0; i + p <= q.length;) { let ok = true; for (let j = 0; j < p; j++) if (q[i + j] !== g[j]) { ok = false; break } if (ok) { cov += p; i += p } else i++ } }
        const sc = cov / total - (o.pPen ?? 0.03) * p
        if (cov >= 2 * p && (!best || sc > best.sc)) best = { p, g, sc, cov: cov / total }
      }
    }
    if (!best) best = { p: Math.min(4, seqs[0].length), g: seqs[0].slice(0, 4), cov: 0 }
    // the rotation: start with the chord the part starts with (if it is in the loop)
    let g = best.g, r = g.indexOf(seqs[0][0]); if (r > 0) g = [...g.slice(r), ...g.slice(0, r)]
    const p = g.length
    const name = {}; for (const x of ps) for (const y of x.seq) name[snd(y.c)] ||= y.c
    const chords = g.map((c) => name[c])
    coverage[L] = best.cov
    // loop length: beats of the instances / their loops
    let beats = 0, cycles = 0
    for (const x of ps) if (x.end != null && x.seq.length >= p) { beats += x.end - x.start; cycles += Math.max(1, x.seq.length * (o.covCycles ? best.cov || 1 : 1) / p) }
    // the last part has no end: count from its chords (first to last rough place) instead
    for (const x of ps) if (x.end == null && x.seq.length > p) { beats += (x.seq[x.seq.length - 1].b - x.seq[0].b) * (o.denK ?? 1); cycles += (x.seq.length - 1) / p }
    const raw = cycles ? beats / cycles : typical
    const OK = (o.odd ? [4, 8, 12, 16, 24, 32] : [4, 8, 16, 32]).filter((c) => c >= 2 * p || c >= 16)
    const C = OK.reduce((a, c) => (Math.abs(Math.log(c / raw)) < Math.abs(Math.log(a / raw)) ? c : a), OK[0])
    // places: the middle of the rough places, then the best lengths in half bars
    const ph = Array.from({ length: p }, () => [])
    for (const x of ps) for (let i = 0; i + p <= x.seq.length; i += p) { const b0 = x.seq[i].b, span = (x.seq[i + p]?.b ?? b0 + C) - b0 || C; for (let j = 0; j < p; j++) ph[j].push(((x.seq[i + j].b - b0) / span) * C) }
    const med = ph.map((a) => (a.sort((u, v) => u - v), a[Math.floor(a.length / 2)] ?? 0))
    loops[L] = { tl: lengths(chords, C, med), C }
  }
  function lengths(chords, C, med) {
    const n = chords.length, H = C / 2, costD = { 1: 0.3, 2: 0, 3: 0.8, 4: 0.05, 6: 0.8, 8: 0.1, 12: 0.8, 16: 0.2 }
    if (o.even) { const base = Math.max(2, Math.floor(C / n / 2) * 2); return chords.map((c, i) => [c, i === n - 1 ? C - base * (n - 1) : base]) }
    // best path over half-bar places
    const cost = Array.from({ length: n + 1 }, () => new Array(H + 1).fill(Infinity)), from = Array.from({ length: n + 1 }, () => new Array(H + 1).fill(-1))
    cost[0][0] = 0
    for (let j = 0; j < n; j++) for (let h = 0; h <= H; h++) {
      if (cost[j][h] === Infinity) continue
      for (const ds of Object.keys(costD)) {
        const d = +ds, h2 = h + d; if (h2 > H) continue
        if (j + 1 === n && h2 !== H) continue
        const c = cost[j][h] + costD[d] + (j + 1 < n ? (o.wMed ?? 0.25) * Math.abs(h2 * 2 - med[j + 1]) / 2 : 0)
        if (c < cost[j + 1][h2]) { cost[j + 1][h2] = c; from[j + 1][h2] = h }
      }
    }
    if (cost[n][H] === Infinity) { const base = Math.max(2, Math.floor(C / n / 2) * 2); return chords.map((c, i) => [c, i === n - 1 ? Math.max(2, C - base * (n - 1)) : base]) }
    const pos = new Array(n + 1); let h = H; for (let j = n; j >= 0; j--) { pos[j] = h; h = from[j][h] }
    return chords.map((c, j) => [c, (pos[j + 1] - pos[j]) * 2])
  }
  // 3) play
  const tl = []
  const put = (c, b, sec) => { if (b > 0) tl.push([c, b, sec]) }
  function fill(loop, beats, sec, fromEnd) {
    const P = loop.reduce((a, x) => a + x[1], 0); let k = 0, done = 0, skip = fromEnd ? (P - (beats % P)) % P : 0
    while (done < beats) { const [c, b] = loop[k++ % loop.length]; const use = Math.min(b - Math.min(skip, b), beats - done); skip = Math.max(0, skip - b); if (use > 0) { put(c, use, sec); done += use } }
  }
  const first = inst.find((p) => loops[p.L])
  if (first && first.start > 0) fill(loops[first.L].tl, first.start, 'Intro', true)
  let last = null
  inst.forEach((p) => {
    const lp = loops[p.L] || last; if (!lp) return
    const len = p.end != null ? p.end - p.start : lp.C * Math.max(1, Math.round(p.seq.length / lp.tl.length))
    fill(lp.tl, len, /verse/i.test(p.L) ? '' : p.L)
    last = lp
  })
  if (duration && last) { const endB = Math.round((duration - f.offset) / spb / 4) * 4, have = tl.reduce((a, x) => a + x[1], 0); if (endB - have >= 4) fill(last.tl, endB - have, 'Outro') }
  for (let k = tl.length - 1; k > 0; k--) if (tl[k][0] === tl[k - 1][0] && tl[k][2] === tl[k - 1][2]) { tl[k - 1][1] += tl[k][1]; tl.splice(k, 1) }
  return { tl, bpm: f.bpm, offset: f.offset, coverage, loops: Object.fromEntries(Object.entries(loops).map(([k, v]) => [k, v.tl.map((x) => x[0] + x[1]).join(' ')])) }
}
