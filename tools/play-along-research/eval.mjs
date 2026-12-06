import { readFileSync } from 'node:fs'
import { pageUnits, lrcLines, sim } from './lib.mjs'
import { v4 } from './v4.mjs'
import { score } from './score.mjs'
const all = { ...JSON.parse(readFileSync('data.json')), ...JSON.parse(readFileSync('data2.json')) }
const HAND = { 'Let It Be': 72, Wonderwall: 87, 'When I Come Around': 98 }
const rows = []
for (const s of Object.values(all)) {
  const lrc = lrcLines(s.lrc); if (!lrc.length || !s.page) continue
  const units = pageUnits(readFileSync(s.page, 'utf8'))
  let bpm = HAND[s.title] || s.bpm || 0; if (bpm > 170) bpm /= 2; if (!bpm) bpm = 90
  const tl = v4(units, lrc, bpm, { duration: s.duration }), sc = score(tl, bpm, lrc, s.duration)
  const lines = units.filter((u) => u.kind === 'line'), real = lrc.filter((l) => l.text)
  const cov = real.filter((l) => lines.some((u) => sim(u.lyric, l.text) >= 0.5 || words2(u.lyric).includes(words2(l.text)))).length / real.length
  const half = tl.filter((x) => x.beats % 2 === 0).length / tl.length
  rows.push([s.title.slice(0, 26), Math.round(cov * 100), sc.meanErr, sc.length, s.duration || '-', Math.round(half * 100)])
}
function words2(t) { return String(t).toLowerCase().replace(/[^a-zא-ת ]/g, '').replace(/\s+/g, ' ').trim() }
console.log('song'.padEnd(26), 'lines w/ chords%', 'err(s)', 'len/real', 'half-bars%')
for (const r of rows) console.log(r[0].padEnd(26), String(r[1]).padStart(8), String(r[2]).padStart(9), String(r[3] + '/' + r[4]).padStart(10), String(r[5]).padStart(8))
