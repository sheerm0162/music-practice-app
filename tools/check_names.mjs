// Name check (Sheer, 2 Dec): do our songs still match when Spotify / Apple Music / YouTube Music write the name differently?
// For every song in data/shared-chords.json we make the names those apps use ("- Remastered 2011", "(feat. X)",
// "(Official Video)", "A, B" artists…) and ask the app's OWN lookup keys (app/src/logic/match.js) if they find it –
// the same keys "Upload data" saves. No internet, no searching: only "is it found right away?".
// Run: node tools/check_names.mjs  → a summary + data/imports/name-check-misses.csv
import { readFileSync, writeFileSync } from 'node:fs'
import { lookupKeys, matchKeys, soundKeyToSave } from '../app/src/logic/match.js'
import { songFrom } from '../app/api/_youtube.js' // YouTube video title → song + artist (the app's own cleaner)

const songs = JSON.parse(readFileSync(new URL('../data/shared-chords.json', import.meta.url))).songs
const saved = new Set()
for (const s of songs) {
  for (const k of matchKeys(s)) saved.add(k)
  const sk = soundKeyToSave(s)
  if (sk) saved.add(sk)
}

// How each app may write the same song. app = where this name style comes from.
const VARIANTS = [
  ['Spotify', 'remaster', (s) => ({ ...s, title: s.title + ' - Remastered 2011' })],
  ['Spotify', 'remaster year first', (s) => ({ ...s, title: s.title + ' - 2015 Remaster' })],
  ['Spotify', 'radio edit', (s) => ({ ...s, title: s.title + ' - Radio Edit' })],
  ['Spotify', 'feat. in title', (s) => ({ ...s, title: s.title + ' (feat. Someone Else)' })],
  ['Spotify', 'two artists with comma', (s) => ({ ...s, artist: s.artist + ', Someone Else' })],
  ['Apple Music', 'two artists with &', (s) => ({ ...s, artist: s.artist + ' & Someone Else' })],
  ['Apple Music', 'explicit', (s) => ({ ...s, title: s.title + ' [Explicit]' })],
  ['Apple Music', 'single version', (s) => ({ ...s, title: s.title + ' (Single Version)' })],
  // YouTube: the app cleans the video title first (api/_youtube.js songFrom) – so we test after that cleaning
  ['YouTube Music', 'Topic channel + (Official Audio)', (s) => songFrom(s.title + ' (Official Audio)', s.artist + ' - Topic')],
  ['YouTube', 'Artist - Song (Official Video)', (s) => songFrom(s.artist + ' - ' + s.title + ' (Official Video)', s.artist + 'VEVO')],
  ['YouTube', 'Song - Artist [Lyric Video], other channel', (s) => songFrom(s.title + ' - ' + s.artist + ' [Lyric Video]', 'Music Lyrics Hub')],
  ['YouTube', 'Artist - Song (Official Music Video) | HD', (s) => songFrom(s.artist + ' - ' + s.title + ' (Official Music Video) | HD', '')],
  ['all', 'UPPER / lower case', (s) => ({ ...s, title: s.title.toUpperCase(), artist: s.artist.toLowerCase() })],
  ['all', '"The" before the band', (s) => ({ ...s, artist: /^the /i.test(s.artist) ? s.artist.slice(4) : 'The ' + s.artist })],
  ['all', 'no ISRC (other app)', (s) => ({ title: s.title, artist: s.artist })],
]

// (YouTube: when the order is unsure, the app takes the order we have chords for – pickOrder)
const found = (song) => [song, song.other].filter(Boolean).some((x) => lookupKeys(x).some((k) => saved.has(k)))
const result = VARIANTS.map(([app, name]) => ({ app, name, ok: 0, miss: [] }))
for (const s of songs) {
  if (!s.title || !s.artist) continue
  VARIANTS.forEach(([, , make], i) => {
    const v = make(s)
    if (found(v)) result[i].ok++
    else result[i].miss.push([s.title, s.artist, v.title, v.artist])
  })
}
const n = songs.length
console.log(`${n} songs · found right away per name style:\n`)
for (const r of result) console.log(`${(r.app + ' · ' + r.name).padEnd(44)} ${((r.ok / n) * 100).toFixed(1).padStart(5)}%  (${r.miss.length} missed)`)
const rows = [['style', 'our title', 'our artist', 'app title', 'app artist']]
for (const r of result) for (const m of r.miss.slice(0, 300)) rows.push([r.app + ' · ' + r.name, ...m])
writeFileSync(new URL('../data/imports/name-check-misses.csv', import.meta.url), rows.map((r) => r.map((x) => '"' + String(x).replace(/"/g, '""') + '"').join(',')).join('\n'))
console.log('\nExamples → data/imports/name-check-misses.csv')
