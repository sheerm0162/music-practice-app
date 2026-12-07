// Order for the page fetch: songs in users' playlists first (5 Dec export + Sheer's of 7 Dec), then the rest.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const R = '/Users/sheermanor/Desktop/Sheer P/Music Practice App/'
const { parsePlaylist } = await import(R + 'app/src/logic/songs.js')
const { lookupKeys, matchKeys } = await import(R + 'app/src/logic/match.js')
const id = (s) => createHash('md5').update(s.title + '|' + s.artist).digest('hex').slice(0, 16)
const lib = JSON.parse(readFileSync(R + 'data/shared-chords.json')).songs.filter((x) => x.site === 'Tab4u' && x.url)
const parse = (t) => { const out = []; let row = [], f = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++ } else if (c === '"') q = false; else f += c } else if (c === '"') q = true; else if (c === ',') { row.push(f); f = '' } else if (c === '\n') { row.push(f); out.push(row); row = []; f = '' } else if (c !== '\r') f += c } if (f || row.length) { row.push(f); out.push(row) } return out }
const [head, ...rows] = parse(readFileSync('../users/playlists.csv', 'utf8'))
const texts = rows.filter((r) => r.length >= head.length).map((r) => r[head.indexOf('playlist')])
texts.push(readFileSync('../users/new-playlist.txt', 'utf8'))
const want = new Set()
for (const t of texts) { const p = parsePlaylist(t); for (const s of (p.songs || p)) for (const k of lookupKeys(s)) want.add(k) }
const first = lib.filter((s) => matchKeys(s).some((k) => want.has(k))).map(id)
writeFileSync('prio.json', JSON.stringify(first))
console.log('users songs in Tab4u library', first.length)
