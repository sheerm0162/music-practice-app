// Round 2 (9 Dec): fixes measured on the records with the bar microscope (barscope.py). Reads songs-better.js → songs-better2.js
import { readFileSync, writeFileSync } from 'node:fs'
const B = JSON.parse(readFileSync('songs-better.js', 'utf8').replace(/^const SONGS = /, '').replace(/;\s*$/, ''))
const [od, shape, mat] = B
const part = (name, chords, n = 1) => Array.from({ length: n }, () => chords.map(([c, b]) => [c, b, name])).flat()
const sh = (f) => f.split('').map((x, i) => (x === 'x' ? null : [40, 45, 50, 55, 59, 64][i] + parseInt(x, 36)))
const firstLine = { od: 17.2, shape: 9.7, mat: 17.1 } // seconds: when the singing starts on the record (only this number is kept)

// ---- עוד פעם: the grid was 1 beat late. Loop = G(3) Em(1) Am(2) Em(2); מעבר = A Em G D (D is not on the chord page) ----
{
  const loop = [['G', 3], ['Em', 1], ['Am', 2], ['Em', 2]], cyc = [['A', 4], ['Em', 4], ['G', 4], ['D', 4]]
  od.tl = [
    ...part('פתיחה', loop, 4), ...part('בית 1', loop, 6), ...part('בית 1', [['G', 3], ['Em', 1]]),
    ...part('מעבר', cyc, 2), ...part('מעבר', [['Am', 2], ['Em', 2], ['G', 4], ['Am', 2], ['Em', 2]]),
    ...part('פזמון', loop, 6), ...part('בית 2', loop, 8), ...part('מעבר', cyc, 2), ...part('פזמון', loop, 12),
    ...part('נגינה (ניחוש)', cyc, 2), ...part('נגינה (ניחוש)', loop, 7), ...part('סיום (ניחוש)', loop, 11), ['G', 4, 'סיום (ניחוש)'],
  ]
  od.bpm = 116.75; od.t0 = 0.05; od.bpmNote = "from the record: 116.75 (audio + the same line in verse 1 and verse 2)"
  od.strum = 'od_verse'; od.patBy = { 'מעבר': 'od_maavar', 'פזמון': 'od_chorus', 'נגינה (ניחוש)': 'od_chorus', 'סיום (ניחוש)': 'od_chorus' }
  od.volBy = { 'פתיחה': 0.8, 'בית 1': 0.85, 'בית 2': 0.85, 'מעבר': 1.05, 'פזמון': 1, 'נגינה (ניחוש)': 1, 'סיום (ניחוש)': 1 }
  od.uniq = ['G', 'Em', 'Am', 'A', 'D']; od.shapes.D = sh('xx0232')
  od.style = 'Round 2: bar grid moved 1 beat (measured), new מעבר chords, strum from the record'
}
// ---- Shape of You: chords confirmed beat by beat; starts at 0.00 (click track); clap on beat 4 in the verse ----
{ shape.t0 = 0; shape.style = 'Round 2: chords confirmed on the record, 3-3-2 rhythm + the clap on beat 4' }
// ---- Matilda: chords + bass confirmed bar by bar; the record picks steady 8th notes ----
{ mat.t0 = 0.19; mat.bpm = 114.1; mat.bpmNote = 'from the record: 114.1 (audio and lyric timing agree)'; mat.style = 'Round 2: chords + bass confirmed on the record, steady 8th-note picking' }

for (const [k, s] of [['od', od], ['shape', shape], ['mat', mat]]) {
  s.sing = +((firstLine[k] - s.t0) * s.bpm / 60).toFixed(2) // exact beat where the singing starts (not rounded to a bar)
  s.title = s.title.replace('better version', 'round 2')
  const miss = [...new Set(s.tl.map((x) => x[0]))].filter((c) => !s.shapes[c]); if (miss.length) throw new Error(s.title + ' no shape ' + miss)
  const beats = s.tl.reduce((a, x) => a + x[1], 0)
  console.log(s.title.padEnd(26), 'bpm', s.bpm, 'bars', beats / 4, 'length', (s.t0 + beats * 60 / s.bpm).toFixed(0), 's | singing starts at beat', s.sing)
}
writeFileSync('songs-better2.js', 'const SONGS = ' + JSON.stringify(B) + ';\n')
writeFileSync('better2.json', JSON.stringify({ od, shape, mat }))
