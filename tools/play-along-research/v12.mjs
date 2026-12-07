// (v12) One steady grid for the whole song. Every chord of the page (in order) gets a start on half bars, chosen together
// by a best-path search: close to its rough time (its line's start + where it sits in the words), lengths of
// 1/2/4 half bars preferred, chord changes on a bar line preferred, and a chord pair keeps the length it had before (loops).
import { sungLines } from './sung.mjs'
const DUR = { 1: 0.25, 2: 0, 3: 0.9, 4: 0.1, 6: 0.9, 8: 0.35 } // half bars → cost
export function v12(units, lrc, hint, duration, o = {}) {
  const { sung, f, spb, real } = sungLines(units, lrc, hint, duration, 'even', o.force || null)
  const nw = real.map((l) => (l.text.match(/[A-Za-zא-ת']+/g) || []).length || 1)
  const spans = sung.map((s, i) => (i + 1 < sung.length ? sung[i + 1].start - s.start : 8))
  const typical = [...spans].sort((a, b) => a - b)[Math.floor(spans.length / 2)] || 8
  const rates = spans.map((L, i) => L / nw[i]).filter((x) => x > 0).sort((a, b) => a - b)
  const perWord = rates[Math.floor(rates.length * 0.25)] || 0.6
  const W = { first: o.wFirst ?? 1.2, other: o.wOther ?? 0.35, bar: o.bar ?? 0.3, loop: o.loop ?? 0.6, durK: o.durK ?? 1 }
  // the stream, cut where a long gap (instrumental) comes
  let st = []
  sung.forEach((s, i) => {
    const long = spans[i] > typical * 2 && spans[i] >= 16
    const L = long ? typical : spans[i]
    const S = Math.max(2, Math.min(L, nw[i] * perWord))
    const base = o.raw ? s.raw + (o.pick ?? 0) : s.start
    s.chords.forEach((c, k) => st.push({ chord: c.chord, b: base + c.frac * S, w: k === 0 && c.frac <= 0.25 ? W.first : W.other, line: i, sec: s.sec, gapAfter: long && k === s.chords.length - 1 ? spans[i] - typical : 0 }))
  })
  const snd = (c) => (/^([A-G][#b]?)(m(?!aj))?/.exec(c) || [c]).slice(1).join('') || c
  if (o.sound !== false) st = st.filter((x, i) => !(i && snd(x.chord) === snd(st[i - 1].chord) && x.w < 1 && !st[i - 1].gapAfter))
  st = st.filter((x, i) => { if (i && x.chord === st[i - 1].chord && !st[i - 1].gapAfter) { st[i - 1].w = Math.max(st[i - 1].w, x.w * 0.5); return false } return true })
  const segs = []; let cur = []
  for (const x of st) { cur.push(x); if (x.gapAfter) { segs.push(cur); cur = [] } }
  if (cur.length) segs.push(cur)
  const tl = []
  const put = (c, b, sec) => { if (b > 0) tl.push([c, b, sec]) }
  let at = 0, lastLoop = null
  function fill(loop, beats, sec) { const P = loop.reduce((a, x) => a + x[1], 0); let k = 0, done = 0; while (done < beats) { const [c, b] = loop[k++ % loop.length]; const use = Math.min(b, beats - done); put(c, use, sec); done += use } }
  for (let pass = 0, prior = null; pass < 1; pass++) {}
  segs.forEach((seg, si) => {
    let prior = new Map()
    let P
    for (let it = 0; it < (o.iters ?? 3); it++) { P = solve(seg, prior); prior = pairs(seg, P) }
    const start = P[0] * 2
    if (si === 0 && start > 0) { const loop = seg.slice(0, 4).map((x, j) => [x.chord, (P[j + 1] - P[j]) * 2 || 4]); fill(loop, start, 'Intro') }
    else if (start > at) fill(lastLoop || [[seg[0].chord, 4]], start - at, 'Instrumental')
    else if (start < at) { // overlap with the part before: cut it
      let cut = at - start; while (cut > 0 && tl.length) { const l = tl[tl.length - 1]; if (l[1] > cut) { l[1] -= cut; cut = 0 } else { cut -= l[1]; tl.pop() } }
    }
    seg.forEach((x, j) => {
      const len = j + 1 < seg.length ? (P[j + 1] - P[j]) * 2 : lastLen(seg, P, j)
      put(x.chord, len, /verse/i.test(x.sec) ? '' : x.sec)
    })
    at = start + seg.reduce((a, x, j) => a + (j + 1 < seg.length ? (P[j + 1] - P[j]) * 2 : lastLen(seg, P, j)), 0)
    const k = Math.min(seg.length, 4); lastLoop = seg.slice(-k).map((x, j) => [x.chord, j + 1 < k ? (P[seg.length - k + j + 1] - P[seg.length - k + j]) * 2 : lastLen(seg, P, seg.length - 1)])
    if (seg[seg.length - 1].gapAfter) { /* the next segment's start fills the gap */ }
  })
  if (duration) { const endB = Math.round((duration - f.offset) / spb / 4) * 4; if (endB - at >= 4) fill(lastLoop || [['C', 4]], endB - at, 'Outro') }
  for (let k = tl.length - 1; k > 0; k--) if (tl[k][0] === tl[k - 1][0] && tl[k][2] === tl[k - 1][2]) { tl[k - 1][1] += tl[k][1]; tl.splice(k, 1) }
  return { tl, bpm: f.bpm, offset: f.offset }

  function lastLen(seg, P, j) { // the last chord: the length the same pair had before, else a bar
    for (let k = j - 1; k > 0; k--) if (seg[k].chord === seg[j].chord && k + 1 < seg.length) return (P[k + 1] - P[k]) * 2
    return 4
  }
  function pairs(seg, P) { // the usual length of each chord after its previous chord
    const m = new Map()
    for (let j = 0; j + 1 < seg.length; j++) { const k = (seg[j - 1]?.chord || '') + '>' + seg[j].chord; (m.get(k) || m.set(k, []).get(k)).push(P[j + 1] - P[j]) }
    for (const [k, v] of m) { const c = {}; v.forEach((d) => (c[d] = (c[d] || 0) + 1)); const best = Object.entries(c).sort((a, b) => b[1] - a[1])[0]; m.set(k, best[1] >= 2 ? +best[0] : null) }
    return m
  }
  function solve(seg, prior) {
    const n = seg.length, lo = Math.floor(seg[0].b / 2) - 4
    const hi = Math.ceil(seg[n - 1].b / 2) + 8
    const R = hi - lo + 1
    const cost = Array.from({ length: n }, () => new Float64Array(R).fill(Infinity)), from = Array.from({ length: n }, () => new Int32Array(R).fill(-1))
    const anchor = (j, p) => seg[j].w * Math.abs(p * 2 - seg[j].b) / 2 + (p % 2 ? W.bar : 0)
    for (let r = 0; r < R; r++) cost[0][r] = anchor(0, lo + r)
    for (let j = 1; j < n; j++) {
      const want = prior.get((seg[j - 2]?.chord || '') + '>' + seg[j - 1].chord)
      for (let r = 0; r < R; r++) {
        if (cost[j - 1][r] === Infinity) continue
        for (const ds of Object.keys(DUR)) {
          const d = +ds, r2 = r + d; if (r2 >= R) continue
          const c = cost[j - 1][r] + W.durK * DUR[d] + (want && want !== d ? W.loop : 0) + anchor(j, lo + r2)
          if (c < cost[j][r2]) { cost[j][r2] = c; from[j][r2] = r }
        }
      }
    }
    let r = 0; for (let k = 1; k < R; k++) if (cost[n - 1][k] < cost[n - 1][r]) r = k
    const P = new Array(n); for (let j = n - 1; j >= 0; j--) { P[j] = lo + r; r = from[j][r] }
    return P
  }
}
