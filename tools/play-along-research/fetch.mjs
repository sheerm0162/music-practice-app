import { writeFileSync, existsSync, readFileSync } from 'node:fs'
const T = await import('/Users/sheermanor/Desktop/Sheer P/Music Practice App/app/api/_tab4u.js')
const SONGS = [
  ['Brown Eyed Girl', 'Van Morrison', 'https://www.tab4u.com/tabs/songs/76267_Van_Morrison_-_Brown_Eyed_Girl.html'],
  ['Riptide', 'Vance Joy', 'https://www.tab4u.com/tabs/songs/5723_Vance_Joy_-_Riptide.html'],
  ['Shake It Off', 'Taylor Swift', 'https://www.tab4u.com/tabs/songs/77670_Taylor_Swift_-_Shake_It_Off.html'],
  ['When I Come Around', 'Green Day', 'https://www.tab4u.com/tabs/songs/75132_Green_day_-_When_I_Come_Around.html'],
  ['Let It Be', 'The Beatles', 'https://www.tab4u.com/tabs/songs/2760_The_Beatles_-_Let_It_Be.html'],
  ['Stand by Me', 'Ben E. King', 'https://www.tab4u.com/tabs/songs/5496_Ben_E__King_-_Stand_by_Me.html'],
  ['Wonderwall', 'Oasis', 'https://www.tab4u.com/tabs/songs/3396_Oasis_-_Wonderwall.html'],
  ['בואי', 'רן דנקר', 'https://www.tab4u.com/tabs/songs/2177_%D7%A8%D7%9F_%D7%93%D7%A0%D7%A7%D7%A8_%D7%95%D7%A2%D7%99%D7%9C%D7%99_%D7%91%D7%95%D7%98%D7%A0%D7%A8_-_%D7%91%D7%95%D7%90%D7%99_%D7%A0%D7%A2%D7%96%D7%95%D7%91.html'],
]
const UA = { 'User-Agent': 'PlayYourList-test/1.0' }
const out = existsSync('data.json') ? JSON.parse(readFileSync('data.json')) : {}
for (const [title, artist, url] of SONGS) {
  const o = out[title] ||= { title, artist, url }
  const f = 'page-' + SONGS.findIndex((s) => s[0] === title) + '.html'
  if (!existsSync(f)) { try { const p = await T.fetchPage(url); writeFileSync(f, typeof p === 'string' ? p : await p.text()) } catch (e) { console.log('  tab4u later:', e.message) } }
  o.page = existsSync(f) ? f : null
  if (o.bpm === undefined) {
    const q = encodeURIComponent(`artist:"${artist}" track:"${title}"`)
    const s = await (await fetch('https://api.deezer.com/search?q=' + q, { headers: UA })).json()
    const id = s.data?.[0]?.id
    const t = id ? await (await fetch('https://api.deezer.com/track/' + id, { headers: UA })).json() : null
    o.bpm = t?.bpm || 0; o.deezer = t ? t.title + ' – ' + t.artist?.name + ' (' + t.duration + 's)' : null; o.duration = t?.duration
  }
  if (o.lrc === undefined) {
    const r = await fetch(`https://lrclib.net/api/get?artist_name=${encodeURIComponent(artist)}&track_name=${encodeURIComponent(title)}`, { headers: UA })
    const j = r.ok ? await r.json() : null
    o.lrc = j?.syncedLyrics || null
  }
  console.log(title, '| bpm', o.bpm, '|', o.deezer, '| lrc', o.lrc ? o.lrc.split('\n').length + ' lines' : 'none')
  writeFileSync('data.json', JSON.stringify(out, null, 1))
}
