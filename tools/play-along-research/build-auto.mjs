import { readFileSync, writeFileSync } from 'node:fs'
import * as M from './decomp.mjs'
import { v13 } from './v13.mjs'
import { v15 } from './v14.mjs'
globalThis.TEMPO2 = true
const S = JSON.parse(readFileSync('songs-best.before-auto.js', 'utf8').replace(/^const SONGS = /, '').replace(/;\s*$/, ''))
const O = [40, 45, 50, 55, 59, 64], sh = (f) => [...f].map((x, i) => (x === 'x' ? null : O[i] + +x))
const NAME = { D4: 'Dsus4', 'A4/7': 'A7sus4' }
const EXTRA = { E: sh('022100'), C: sh('x32010'), Em: sh('022000'), D: sh('xx0232'), A: sh('x02220'), Em7: sh('022033'), Fmaj7: sh('xx3210') }
function auto(t, fn, base, extra) {
  const { s, lrc, units, tr } = M.load(t), h = { ...M.HAND[t], tl: M.arr(M.HAND[t].tl) }
  const until = h.offset + h.tl.reduce((a, x) => a + x.beats, 0) * 60 / h.bpm
  const r = fn(units, lrc, M.hintOf(t, s), s.duration || until)
  const v = { tl: M.arr(r.tl), bpm: r.bpm, offset: r.offset, transpose: tr }
  const score = [M.agree(v, h, until), M.onTime(v, h, until)]
  const tl = r.tl.map(([c, b, sec]) => [NAME[c] || c, b, sec || ''])
  const uniq = [...new Set(tl.map((x) => x[0]))]
  const shapes = {}; for (const c of uniq) { shapes[c] = base.shapes[c] || EXTRA[c]; if (!shapes[c]) throw new Error(t + ' no shape ' + c) }
  console.log(t, score, r.bpm.toFixed(2), uniq)
  return { ...base, bpm: Math.round(r.bpm), bpmNote: 'found from the synced lyrics: ' + r.bpm.toFixed(1), tl, uniq: uniq.slice(0, 6), shapes, transpose: tr, strum: 'pop', patBy: {}, push: false, timed: true, score, ...extra }
}
const ww = S[0], rip = S[1]
const wwAuto = auto('Wonderwall', (u, l, hi, d) => v15(u, l, hi, d), ww, { title: 'Wonderwall – automatic', keyNote: 'capo 2 (from the chord page)', style: 'Automatic: chord page + synced lyrics, one strum' })
const ripAuto = auto('Riptide', (u, l, hi, d) => v15(u, l, hi, d), rip, { title: 'Riptide – automatic', keyNote: 'no capo (the chord page\'s key – the record is 1 fret higher)', style: 'Automatic: chord page + synced lyrics, one strum' })
const songs = [ww, wwAuto, rip, ripAuto, S[3], S[4]]
writeFileSync('songs-best.js', 'const SONGS = ' + JSON.stringify(songs) + ';\n')
writeFileSync('auto-scores.json', JSON.stringify({ Wonderwall: wwAuto.score, Riptide: ripAuto.score }))
console.log(songs.map((s) => s.title).join(' | '))
