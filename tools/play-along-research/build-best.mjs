import { readFileSync, writeFileSync } from 'node:fs'
const ALL = JSON.parse(readFileSync('songs.js', 'utf8').replace(/^const SONGS = /, '').replace(/;\s*$/, ''))
const WW = JSON.parse(readFileSync('songs-ww.js', 'utf8').replace(/^const SONGS = /, '').replace(/;\s*$/, ''))[0]
const B = JSON.parse(readFileSync('best3.json'))
const O = [40, 45, 50, 55, 59, 64], sh = (f) => [...f].map((x, i) => (x === 'x' ? null : O[i] + +x))
const url = (t) => ALL.find((s) => s.title === t).url
const card = (title, artist, b, extra) => ({ title: title + ' – best version', artist, bpm: Math.round(b.bpm), bpmNote: `measured on the record: ${b.bpm}`, timed: true, url: url(title), tl: b.tl, pick: 'arp', defaultKind: 'strum', keyNote: '', transpose: 0, ...extra })
const songs = [
  WW,
  card('Riptide', 'Vance Joy', B.Riptide, { transpose: 1, keyNote: 'capo 1 (the record is in B♭ minor)', strum: 'rip_verse', patBy: { Chorus: 'rip_chorus', Bridge: 'rip_bridge' }, style: 'Hand-checked: lessons + the record\'s timing',
    uniq: ['Am', 'G', 'C', 'F'], shapes: { Am: sh('x02210'), G: sh('320033'), C: sh('x32010'), F: sh('xx3210') } }),
  card('Let It Be', 'The Beatles', B['Let It Be'], { strum: 'lib', style: 'Hand-checked: lessons + the record\'s timing', pick: 'arp',
    uniq: ['C', 'G', 'Am', 'F'], shapes: { C: sh('x32010'), G: sh('320003'), Am: sh('x02210'), F: sh('133211'), 'C/E': sh('032010'), Dm: sh('xx0231'), Bb: sh('x13331'), 'F/A': sh('x03211') } }),
  card('Stand by Me', 'Ben E. King', B['Stand by Me'], { strum: 'sbm', pick: 'travis', style: 'Hand-checked: lessons + the record\'s timing',
    uniq: ['A', 'F#m', 'D', 'E'], shapes: { A: sh('x02220'), 'F#m': sh('244222'), D: sh('xx0232'), E: sh('022100') } }),
]
for (const s of songs) { const miss = [...new Set(s.tl.map((x) => x[0]))].filter((c) => !s.shapes[c]); if (miss.length) throw new Error(s.title + ' no shape ' + miss) }
writeFileSync('songs-best.js', 'const SONGS = ' + JSON.stringify(songs) + ';\n')
console.log(songs.map((s) => s.title + ' ' + s.bpm + ' ' + Math.round(s.tl.reduce((a, x) => a + x[1], 0) / 4) + ' bars').join('\n'))
