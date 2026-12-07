// (v14) Parts found by the code. The sung lines are cut into parts so that each part is explained by ONE chord loop
// (best cut = most chords covered by their part's loop, minus a cost per part). Each part then plays its loop steadily (v13).
import { v13 } from './v13.mjs'
import { sungLines } from './sung.mjs'
const snd = (c) => { const m = /^([A-G][#b]?)(m(?!aj))?/.exec(c || ''); return m ? m[1] + (m[2] || '') : c }
function bestLoop(q) {
  let best = { cov: 0, p: 0 }
  for (let p = 2; p <= 8; p++) {
    const seen = new Set()
    for (let i = 0; i + p <= q.length; i++) {
      const g = q.slice(i, i + p), k = g.join(' '); if (seen.has(k) || new Set(g).size < 2) continue; seen.add(k)
      let cov = 0; for (let x = 0; x + p <= q.length;) { let ok = true; for (let j = 0; j < p; j++) if (q[x + j] !== g[j]) { ok = false; break } if (ok) { cov += p; x += p } else x++ }
      if (cov >= 2 * p && cov - 0.3 * p > best.cov - 0.3 * best.p) best = { cov, p, g }
    }
  }
  return best
}
export function v14(units, lrc, hint, duration, o = {}) {
  const { sung } = sungLines(units, lrc, hint, duration, 'even', o.force || null)
  const per = sung.map((s) => s.chords.filter((c, ci, cs) => !(o.passing && ci + 1 < cs.length && cs[ci + 1].frac - c.frac < o.passing)).map((c) => snd(c.chord)))
  const n = sung.length, lam = o.lam ?? 3, minLines = o.minLines ?? 2
  const seqOf = (a, b) => { const q = []; for (let i = a; i < b; i++) for (const c of per[i]) if (!q.length || q[q.length - 1] !== c) q.push(c); return q }
  const costOf = (a, b) => { const q = seqOf(a, b); if (q.length < 2) return q.length; const r = bestLoop(q); return q.length - r.cov }
  const best = new Array(n + 1).fill(Infinity), from = new Array(n + 1).fill(0); best[0] = 0
  for (let b = 1; b <= n; b++) for (let a = Math.max(0, b - (o.maxLines ?? 16)); a <= b - 1; a++) {
    if (b - a < minLines && !(a === 0 || b === n)) continue
    const c = best[a] + costOf(a, b) + lam
    if (c < best[b]) { best[b] = c; from[b] = a }
  }
  const cuts = []; for (let b = n; b > 0; b = from[b]) cuts.unshift(from[b])
  const seg = new Array(n); cuts.forEach((a, k) => { const b = k + 1 < cuts.length ? cuts[k + 1] : n; for (let i = a; i < b; i++) seg[i] = 'P' + k })
  const r = v13(units, lrc, hint, duration, { even: 1, pPen: 0.01, ...o, labelOf: (i) => seg[i] })
  const covered = n ? 1 - (best[n] - lam * cuts.length) / Math.max(1, per.flat().length) : 0
  return { ...r, parts: cuts.length, covered }
}
// (v15) One loop when one loop covers the song (≥ 70%), else the parts (v14)
export function v15(units, lrc, hint, duration, o = {}) {
  const one = v13(units, lrc, hint, duration, { even: 1, noLabels: 1, pPen: 0.01, ...o })
  const cov = one.coverage.Verse || 0
  if (cov >= (o.oneAt ?? 0.7)) return { ...one, how: 'one loop', covered: cov }
  const p = v14(units, lrc, hint, duration, { lam: 1, ...o })
  return { ...p, how: p.parts + ' parts' }
}
