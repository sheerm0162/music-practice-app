// Demo best versions: find each demo song's cached chord page + synced lyric times + audio check (numbers only)
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
const A = '../auto/'
const demo = JSON.parse(readFileSync('/Users/sheermanor/Desktop/Sheer P/Music Practice App/app/src/demo/demo-data.json')).autoChords.songs
const lib = JSON.parse(readFileSync('/Users/sheermanor/Desktop/Sheer P/Music Practice App/data/shared-chords.json')).songs
const id = (s) => createHash('md5').update(s.title + '|' + s.artist).digest('hex').slice(0, 16)
const skip = new Set(['Wonderwall|Oasis', 'Riptide|Vance Joy', 'Let It Be|The Beatles', 'Stand by Me|Ben E. King'])
const rows = []
for (const d of demo) {
  const key = d.title + '|' + d.artist; if (skip.has(key)) continue
  const cands = lib.filter((x) => x.url === d.url)
  let hit = null
  for (const c of cands) { const k = id(c); if (existsSync(A + 'cache/page/' + k + '.html')) { hit = { k, c }; break } }
  const k = hit?.k
  const has = (p) => k && existsSync(A + 'cache/' + p)
  rows.push({ key, url: d.url, k, libTitle: hit?.c.title, page: has('page/' + k + '.html'), lrc: has('lrc/' + k + '.json') && !!JSON.parse(readFileSync(A + 'cache/lrc/' + k + '.json')).lrc, dz: has('dz/' + k + '.json'), audio: has('audio/' + k + '.json') ? JSON.parse(readFileSync(A + 'cache/audio/' + k + '.json')) : null })
}
writeFileSync('gather.json', JSON.stringify(rows, null, 1))
for (const r of rows) console.log(r.key.padEnd(48), r.k || '-', r.page ? 'P' : '.', r.lrc ? 'L' : '.', r.dz ? 'D' : '.', r.audio ? JSON.stringify(r.audio).slice(0, 90) : '')
