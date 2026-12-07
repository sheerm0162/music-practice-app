// A listening page: confident automatic songs from users' playlists (chords + beats only – no lyrics).
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { chordShapes } from './diagrams-node.mjs'
const A = JSON.parse(readFileSync('../auto/play-along-auto.json')).songs
const prio = new Set(JSON.parse(readFileSync('../auto/prio-all.json')))
const id = (s) => createHash('md5').update(s.title + '|' + s.artist).digest('hex').slice(0, 16)
const O = [40, 45, 50, 55, 59, 64]
const midi = (sh) => sh.frets.map((f, i) => (f < 0 ? null : O[i] + (f === 0 ? 0 : f + sh.baseFret - 1)))
const MAX = +process.argv[2] || 10
const pick = A.filter((s) => s.ok && prio.has(id(s))).sort((a, b) => /[א-ת]/.test(a.title) - /[א-ת]/.test(b.title))
const he = pick.filter((s) => /[א-ת]/.test(s.title)), en = pick.filter((s) => !/[א-ת]/.test(s.title))
const chosen = [...en.slice(0, Math.ceil(MAX / 2)), ...he.slice(0, Math.floor(MAX / 2))]
const songs = []
for (const s of chosen) {
  const uniq = [...new Set(s.tl.map((x) => x[0]))], shapes = {}
  let bad = false
  for (const c of uniq) { const sh = chordShapes(c)[0]; if (!sh) { bad = true; break } shapes[c] = midi(sh) }
  if (bad) continue
  songs.push({ title: s.title, artist: s.artist, bpm: Math.round(s.bpm), bpmNote: 'found from the synced lyrics: ' + s.bpm.toFixed(1), timed: true, url: s.url, tl: s.tl.map(([c, b]) => [c, b, '']),
    uniq: uniq.slice(0, 6), shapes, transpose: s.capo || 0, keyNote: s.capo ? 'capo ' + s.capo + ' (from the chord page)' : '', strum: 'pop', pick: 'arp', defaultKind: 'strum', patBy: {}, push: false,
    style: 'Automatic · loop ' + s.loops.Verse })
}
writeFileSync('songs-samples.js', 'const SONGS = ' + JSON.stringify(songs) + ';\n')
console.log(songs.length, 'of', pick.length, 'good users songs:', songs.map((s) => s.title + ' – ' + s.artist).join(' | '))
