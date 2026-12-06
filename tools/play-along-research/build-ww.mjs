import { readFileSync, writeFileSync } from 'node:fs'
const ALL = JSON.parse(readFileSync('songs.js', 'utf8').replace(/^const SONGS = /, '').replace(/;\s*$/, ''))
const ref = JSON.parse(readFileSync('wonderwall-ref.json'))
const auto = ALL.find((s) => s.title === 'Wonderwall')
const O = [40, 45, 50, 55, 59, 64], sh = (f) => [...f].map((x, i) => (x === 'x' ? null : O[i] + +x))
const shapes = { Em7: sh('022033'), G: sh('320033'), Dsus4: sh('xx0233'), A7sus4: sh('x02033'), Cadd9: sh('x32033'), 'G/F#': sh('2x0033') }
// a short lead-in so bar 1 lands where the record's guitar starts (the fit says 1.6 s)
const best = {
  title: 'Wonderwall – best version', artist: 'Oasis', bpm: Math.round(ref.bpm), bpmNote: `measured on the record: ${ref.bpm}`,
  transpose: 2, keyNote: 'capo 2 (the record is in F# minor)', strum: 'ww_lesson', pick: 'arp', defaultKind: 'strum',
  patBy: { 'Pre-chorus': 'ww_pre' }, push: true, style: 'Hand-checked: lesson chart + the record\'s timing', timed: true, url: auto.url,
  tl: ref.tl, uniq: ['Em7', 'G', 'Dsus4', 'A7sus4', 'Cadd9'], shapes,
}
const autoCard = { ...auto, title: 'Wonderwall – automatic (v7)', style: 'What the app would make by itself today' }
writeFileSync('songs-ww.js', 'const SONGS = ' + JSON.stringify([best, autoCard]) + ';\n')
console.log('best bars', ref.tl.reduce((s, x) => s + x[1], 0) / 4, 'auto bars', auto.tl.reduce((s, x) => s + x[1], 0) / 4)
