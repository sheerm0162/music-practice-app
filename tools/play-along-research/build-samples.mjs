// A listening page: confident automatic songs from users' playlists (chords + beats only – no lyrics).
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { chordShapes } from './diagrams-node.mjs'
import { lrcLines } from './lib.mjs'
const A = JSON.parse(readFileSync('../auto/play-along-auto.json')).songs
const prio = new Set(JSON.parse(readFileSync('../auto/prio-all.json')))
const id = (s) => createHash('md5').update(s.title + '|' + s.artist).digest('hex').slice(0, 16)
const O = [40, 45, 50, 55, 59, 64]
const midi = (sh) => sh.frets.map((f, i) => (f < 0 ? null : O[i] + (f === 0 ? 0 : f + sh.baseFret - 1)))
const MAX = +process.argv[2] || 10
const pick = A.filter((s) => s.ok && s.audioPass && prio.has(id(s))).sort((a, b) => /[א-ת]/.test(a.title) - /[א-ת]/.test(b.title))
const he = pick.filter((s) => /[א-ת]/.test(s.title)), en = pick.filter((s) => !/[א-ת]/.test(s.title))
const chosen = [...en.slice(0, Math.ceil(MAX / 2)), ...he.slice(0, Math.floor(MAX / 2))]
const songs = []
for (const s of chosen) {
  const uniq = [...new Set(s.tl.map((x) => x[0]))], shapes = {}
  let bad = false
  for (const c of uniq) { const sh = chordShapes(c)[0]; if (!sh) { bad = true; break } shapes[c] = midi(sh) }
  if (bad) continue
  // (8 Dec) where the singing starts (beat), from the first synced line time – only this number is kept, no lyrics
  const L = JSON.parse(readFileSync('../auto/cache/lrc/' + id(s) + '.json')), first = lrcLines(L.lrc)[0].t
  const sing0 = Math.round((first - s.offset) * s.bpm / 60)
  // intro = whole loops starting on the loop's first chord (was: filled from the end → often started mid-loop)
  const loop = s.loops.Verse.split(' ').map((x) => { const m = x.match(/^(.*?)(16|12|8|6|4|3|2|1)$/) || x.match(/^(.*?)(\d+)$/); return [m[1], +m[2]] })
  const LEN = loop.reduce((a, x) => a + x[1], 0), n = Math.max(1, Math.round(sing0 / LEN))
  const rest = []; let b = 0
  for (const [c, beats] of s.tl) { const e = b + beats; if (e > sing0) rest.push([c, Math.min(beats, e - sing0)]); b = e }
  const intro = []; for (let k = 0; k < n; k++) for (const [c, beats] of loop) intro.push([c, beats, 'Intro'])
  s.tl = [...intro, ...rest.map(([c, beats], j) => [c, beats, j === 0 ? 'Singing' : ''])]
  const sing = n * LEN
  songs.push({ sing, title: s.title, artist: s.artist, bpm: Math.round(s.bpm), bpmNote: 'from the record\'s audio: ' + s.bpm.toFixed(2), timed: true, url: s.url, tl: s.tl,
    uniq: uniq.slice(0, 6), shapes, transpose: (s.capo || 0) + (s.keyShift || 0), keyNote: [s.capo ? 'capo ' + s.capo + ' (chord page)' : '', s.keyShift ? 'moved ' + (s.keyShift > 0 ? 'up' : 'down') + ' 1 fret to match the record' : ''].filter(Boolean).join(' · '), strum: 'pop', pick: 'arp', defaultKind: 'strum', patBy: {}, push: false,
    style: 'Automatic · passed the audio check · loop ' + s.loops.Verse })
}
writeFileSync('songs-samples.js', 'const SONGS = ' + JSON.stringify(songs) + ';\n')
console.log(songs.length, 'of', pick.length, 'good users songs:', songs.map((s) => s.title + ' – ' + s.artist).join(' | '))
