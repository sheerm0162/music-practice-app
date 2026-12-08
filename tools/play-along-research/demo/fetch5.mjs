// Fetch chord page + synced lyric times + Deezer speed for demo songs not in the cache. Saved under dl/ (numbers + page only).
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const demo = JSON.parse(readFileSync('/Users/sheermanor/Desktop/Sheer P/Music Practice App/app/src/demo/demo-data.json')).autoChords.songs
const g = JSON.parse(readFileSync('gather.json'))
const need = g.filter((r) => !r.k).map((r) => demo.find((d) => d.title + '|' + d.artist === r.key))
const UA = { 'User-Agent': 'Mozilla/5.0' }
const j = async (u) => (await fetch(u, { headers: UA })).json()
for (const d of need) {
  const k = 'd' + createHash('md5').update(d.title + '|' + d.artist).digest('hex').slice(0, 15)
  const html = await (await fetch(d.url, { headers: UA })).text()
  writeFileSync('dl/' + k + '.html', html)
  const t = d.title.replace(/\s*\(.*\)$/, '')
  let L = await j(`https://lrclib.net/api/get?artist_name=${encodeURIComponent(d.artist)}&track_name=${encodeURIComponent(t)}`)
  if (!L.syncedLyrics) { const s = await j(`https://lrclib.net/api/search?artist_name=${encodeURIComponent(d.artist)}&track_name=${encodeURIComponent(t)}`); L = s.find((x) => x.syncedLyrics) || {} }
  const times = (L.syncedLyrics || '').split('\n').map((l) => /^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)$/.exec(l)).filter(Boolean)
  const sr = await j('https://api.deezer.com/search?q=' + encodeURIComponent(`artist:"${d.artist}" track:"${t}"`))
  const hit = (sr.data || []).find((x) => !L.duration || Math.abs(x.duration - L.duration) < 6) || (sr.data || [])[0]
  const tr = hit ? await j('https://api.deezer.com/track/' + hit.id) : {}
  // lyric text is used only in memory to match lines; we keep times + a word count per line
  writeFileSync('dl/' + k + '.json', JSON.stringify({ key: d.title + '|' + d.artist, url: d.url, lrcDuration: L.duration, lrc: L.syncedLyrics || '', dz: { bpm: tr.bpm, duration: tr.duration, title: tr.title } }))
  console.log(d.title, '| page', html.length, '| lrc lines', times.length, L.duration, '| deezer', tr.bpm, tr.duration)
}
