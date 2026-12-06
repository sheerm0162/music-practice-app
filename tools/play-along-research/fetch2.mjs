import { writeFileSync, existsSync, readFileSync } from 'node:fs'
const T = await import('/Users/sheermanor/Desktop/Sheer P/Music Practice App/app/api/_tab4u.js')
const UA = { 'User-Agent': 'PlayYourList/1.0 (chord practice app)' }
const list = JSON.parse(readFileSync('more.json'))
const out = existsSync('data2.json') ? JSON.parse(readFileSync('data2.json')) : {}
const clean = (t) => (T.cleanTitle(t) || t).replace(/\s*-\s*remaster(ed)?.*$/i, '').trim()
const first = (a) => a.split(/\s*(?:,|&| x | feat\.? )\s*/i)[0]
for (const [n, [title, artist, url]] of list.entries()) {
  const o = out[title] ||= { title, artist, url }
  const f = `page2-${n}.html`
  if (!existsSync(f)) { try { const p = await T.fetchPage(url); writeFileSync(f, typeof p === 'string' ? p : await p.text()) } catch (e) { console.log('tab4u later:', title, e.message) } }
  o.page = existsSync(f) ? f : null
  const t = clean(title), a = first(artist)
  if (o.bpm === undefined) {
    try {
      const s = await (await fetch('https://api.deezer.com/search?q=' + encodeURIComponent(`artist:"${a}" track:"${t}"`), { headers: UA })).json()
      const id = s.data?.[0]?.id, tr = id ? await (await fetch('https://api.deezer.com/track/' + id, { headers: UA })).json() : null
      o.bpm = tr?.bpm || 0; o.duration = tr?.duration || null
    } catch { o.bpm = 0 }
  }
  if (o.lrc === undefined) {
    o.lrc = null
    for (const u of [`https://lrclib.net/api/get?artist_name=${encodeURIComponent(a)}&track_name=${encodeURIComponent(t)}`, `https://lrclib.net/api/search?q=${encodeURIComponent(t + ' ' + a)}`]) {
      try { const r = await fetch(u, { headers: UA }); if (!r.ok) continue; const j = await r.json(); const x = Array.isArray(j) ? j.find((y) => y.syncedLyrics) : j; if (x?.syncedLyrics) { o.lrc = x.syncedLyrics; o.duration ||= Math.round(x.duration); break } } catch { }
    }
  }
  console.log(title, '| page', !!o.page, '| bpm', o.bpm, '| lrc', o.lrc ? 'yes' : 'no')
  writeFileSync('data2.json', JSON.stringify(out, null, 1))
}
