import { readFileSync } from 'node:fs'
import { lrcLines } from './lib.mjs'
const all = { ...JSON.parse(readFileSync('data.json')), ...JSON.parse(readFileSync('data2.json')) }
const TRUE = { 'Let It Be': 72, Wonderwall: 87, 'When I Come Around': 98 } // well-known, for checking
// estimate: line durations should be whole bars (pairs of lines often = 2 or 4 bars). Score a tempo by how close
// the durations of lines AND of line pairs are to whole bars; prefer 70–140.
function est(lrc) {
  const t = lrc.filter((l) => l.text).map((l) => l.t)
  const d = []; for (let i = 0; i + 1 < t.length; i++) { const x = t[i + 1] - t[i]; if (x > 1 && x < 12) d.push(x) }
  for (let i = 0; i + 2 < t.length; i++) { const x = t[i + 2] - t[i]; if (x > 2 && x < 16) d.push(x) }
  let best = null
  for (let b = 70; b <= 140; b += 0.5) {
    const bar = 240 / b
    const e = d.map((x) => { const r = x / bar; return Math.abs(r - Math.round(r)) }).reduce((a, c) => a + c, 0) / d.length
    if (!best || e < best.e) best = { b, e }
  }
  return best
}
let ok = 0, n = 0
for (const s of Object.values(all)) {
  const lrc = lrcLines(s.lrc); if (!lrc.length) continue
  const e = est(lrc)
  let ref = TRUE[s.title] || (s.bpm ? (s.bpm > 140 ? s.bpm / 2 : s.bpm) : null)
  const good = ref ? [ref, ref * 2, ref / 2].some((r) => Math.abs(r - e.b) / r < 0.04) : null
  if (ref) { n++; if (good) ok++ }
  console.log(s.title.slice(0, 28).padEnd(28), 'estimate', e.b, '(err ' + e.e.toFixed(3) + ')', '| known', ref ?? '-', good == null ? '' : good ? '✓' : '✗')
}
console.log('right (within 4%, or double/half):', ok + '/' + n)
