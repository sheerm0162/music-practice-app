// Add ISRC codes to my songs (#53): reads a TuneMyMusic CSV of my playlist → data/isrc.json { "title|artist": ISRC }
// Run: node tools/add_isrc.mjs "<file.csv>"
import fs from 'node:fs'
import { parsePlaylist } from '../app/src/logic/songs.js'
import { cleanKey } from '../app/src/logic/match.js'
const data = new URL('../data/', import.meta.url)
const mine = parsePlaylist(fs.readFileSync(new URL('playlist.txt', data), 'utf8'))
const csv = parsePlaylist(fs.readFileSync(process.argv[2], 'utf8'))
const key = (s) => s.title + '|' + s.artist
const exact = new Map(csv.map((s) => [key(s), s]))
const clean = new Map(csv.map((s) => [cleanKey(s), s]))
const out = {}
const renamed = []
for (const s of mine) {
  const hit = exact.get(key(s)) || clean.get(cleanKey(s))
  if (!hit?.isrc) continue
  out[key(s)] = hit.isrc
  if (!exact.has(key(s))) renamed.push(`${key(s)}  →  ${key(hit)}`)
}
fs.writeFileSync(new URL('isrc.json', data), JSON.stringify(out, null, 1))
console.log(`${Object.keys(out).length} of ${mine.length} songs have a code; matched by clean name:`)
console.log(renamed.join('\n'))
console.log('no match:\n' + mine.filter((s) => !out[key(s)]).map(key).join('\n'))
