// Build songs.js for the test page from v5 (v4.mjs). Songs with no synced lyrics keep the page-order timeline.
import { readFileSync, writeFileSync } from 'node:fs'
import { pageUnits, lrcLines, pageCapo } from './lib.mjs'
import { v4 } from './v4.mjs'
const data = JSON.parse(readFileSync('data.json')), old = JSON.parse(readFileSync('timeline.json'))
const ps = JSON.parse(readFileSync('pageshapes.json')), as = JSON.parse(readFileSync('shapes.json'))
const SET = JSON.parse(readFileSync('settings.json'))
const idx = Object.keys(data), out = []
for (const s of Object.values(data)) {
  const set = SET[s.title] || {}, html = readFileSync(s.page, 'utf8'), lrc = lrcLines(s.lrc)
  let bpm = set.bpm || s.bpm || 90; if (!set.bpm && bpm > 170) bpm /= 2
  const tl = lrc.length ? v4(pageUnits(html), lrc, bpm, { duration: s.duration }).map((x) => [x.chord, x.beats, /^verse$/i.test(x.section || '') ? '' : x.section || '']) : old[s.title].timeline.map((x) => [x.chord, x.beats, /^verse$/i.test(x.section) ? '' : x.section])
  const uniq = [...new Set(tl.map((x) => x[0]))].slice(0, 8), pi = idx.indexOf(s.title), capo = pageCapo(html), pshape = old[s.title].pageShapes || {}
  const shapes = {}; for (const c of new Set([...tl.map((x) => x[0]), ...uniq])) shapes[c] = pshape[c] || ps[pi]?.[c] || as[c] || as[c.replace(/^D4$/, 'Dsus4')]
  out.push({ title: s.title, artist: s.artist, bpm: Math.round(bpm), bpmNote: set.bpmNote || (s.bpm ? 'Deezer' + (s.bpm > 170 ? ' (halved)' : '') : 'unknown'),
    transpose: (set.transpose || 0) + capo, keyNote: set.keyNote || (capo ? `capo ${capo} (from the chord page)` : ''), strum: set.strum, pick: set.pick, defaultKind: set.defaultKind || 'strum', style: set.style,
    timed: lrc.length > 0, url: s.url, tl, uniq, shapes })
}
const miss = out.flatMap((o) => Object.entries(o.shapes).filter(([, v]) => !v).map(([k]) => o.title + ':' + k))
writeFileSync('songs.js', 'const SONGS = ' + JSON.stringify(out) + ';\n')
console.log('songs.js', readFileSync('songs.js').length, 'missing shapes:', miss.join(' ') || 'none')
