// Which songs of a friend's CSV have no chords in our data? → JSON list for tools/find_missing.py
// (uses the app's own matching, so it's the same answer the app gives)
import fs from 'node:fs'
import { parsePlaylist, buildLibrary } from '../app/src/logic/songs.js'
import { buildAliases } from '../app/src/logic/match.js'
const data = new URL('../data/', import.meta.url)
const read = (f, none) => (fs.existsSync(new URL(f, data)) ? JSON.parse(fs.readFileSync(new URL(f, data))) : none)
const shared = read('shared-chords.json', { songs: [] }).songs
const fixes = Object.entries(read('link-fixes.json', {})).map(([k, f]) => ({ title: k.slice(0, k.lastIndexOf('|')), artist: k.slice(k.lastIndexOf('|') + 1), ...f }))
const songs = [...fixes, ...read('song-chords.json').songs, ...read('song-chords-auto.json').songs, ...shared]
const links = read('song-links.json', {})
const key = (s) => s.title + '|' + s.artist
const isrcs = { ...read('isrc.json', {}), ...Object.fromEntries(shared.filter((s) => s.isrc).map((s) => [key(s), s.isrc])) }
const aliases = buildAliases(new Set([...songs.map(key), ...Object.keys(links)]), isrcs)
const library = buildLibrary(parsePlaylist(fs.readFileSync(process.argv[2], 'utf8')), { songs }, links, aliases)
console.log(JSON.stringify(library.filter((s) => !s.chords).map(({ title, artist, isrc }) => ({ title, artist, isrc }))))
console.error(`${library.filter((s) => s.chords).length} of ${library.length} songs have chords`)
