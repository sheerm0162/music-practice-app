import { readFileSync, writeFileSync } from 'node:fs'
import { pageUnits, lrcLines, pageCapo, pageShapesOf } from './lib.mjs'
import { v4 } from './v4.mjs'
const SONGS = JSON.parse(readFileSync('songs.js', 'utf8').replace(/^const SONGS = /, '').replace(/;\s*$/, ''))
const d2 = JSON.parse(readFileSync('data2.json')), as = JSON.parse(readFileSync('shapes.json'))
const ADD = ['Hotel California', 'Creep', 'Let Her Go', 'תתארו לכם', 'אדון שוקו']
// tempo from the lyrics (only when it fits well), the same as tempo.mjs
function est(lrc) {
  const t = lrc.filter((l) => l.text).map((l) => l.t), d = []
  for (let i = 0; i + 1 < t.length; i++) { const x = t[i + 1] - t[i]; if (x > 1 && x < 12) d.push(x) }
  for (let i = 0; i + 2 < t.length; i++) { const x = t[i + 2] - t[i]; if (x > 2 && x < 16) d.push(x) }
  let best = null
  for (let b = 70; b <= 140; b += 0.5) { const bar = 240 / b, e = d.map((x) => Math.abs(x / bar - Math.round(x / bar))).reduce((a, c) => a + c, 0) / d.length; if (!best || e < best.e) best = { b, e } }
  return best
}
// a starting pattern by speed (auto)
const auto = (bpm) => bpm < 80 ? { strum: 'ballad', pick: 'arp', defaultKind: 'pick', style: 'Slow: picked (auto)' } : bpm < 110 ? { strum: 'pop', pick: 'travis', defaultKind: 'strum', style: 'Mid speed: pop strum (auto)' } : { strum: 'riptide', pick: 'arp', defaultKind: 'strum', style: 'Fast: driving strum (auto)' }
const { chordShapes } = await import('./diag.mjs').catch(() => ({}))
for (const title of ADD) {
  const s = d2[title], html = readFileSync(s.page, 'utf8'), lrc = lrcLines(s.lrc)
  let bpm = s.bpm, note = 'Deezer'
  if (bpm > 170) { bpm /= 2; note += ' (halved)' }
  else if (bpm > 140) { const e = est(lrc); if (e.e < 0.15 && Math.abs(e.b - bpm / 2) / (bpm / 2) < 0.04) { bpm /= 2; note += ' (halved: the lyrics timing says half)' } }
  if (!bpm) { const e = est(lrc); if (e.e < 0.15) { bpm = e.b; note = 'from the lyrics timing' } else { bpm = 90; note = 'unknown' } }
  const tl = v4(pageUnits(html), lrc, bpm, { duration: s.duration }).map((x) => [x.chord, x.beats, /^verse$/i.test(x.section || '') ? '' : x.section || ''])
  const ps = pageShapesOf(html), capo = pageCapo(html)
  const uniq = [...new Set(tl.map((x) => x[0]))].slice(0, 8), shapes = {}
  for (const c of new Set([...tl.map((x) => x[0]), ...uniq])) shapes[c] = ps[c] || as[c] || null
  const st = auto(bpm)
  SONGS.push({ title, artist: s.artist, bpm: Math.round(bpm), bpmNote: note, transpose: capo, keyNote: capo ? `capo ${capo} (from the chord page)` : '', ...st, timed: true, url: s.url, tl, uniq, shapes, fresh: true })
  console.log(title, Math.round(bpm), note, st.style, 'capo', capo, 'no shape:', Object.keys(shapes).filter((k) => !shapes[k]).join(',') || '-')
}
writeFileSync('songs.js', 'const SONGS = ' + JSON.stringify(SONGS) + ';\n')
