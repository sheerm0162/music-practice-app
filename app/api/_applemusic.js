// (#263) "Paste your Apple Music playlist link": the playlist's PUBLIC share page → the song list (the same CSV the
// file import uses). Sheer's decision (4 Dec 2026), for a small friends test: ONE plain read of the page a browser
// gets – no login, no private Apple API, no retries, and no workaround if Apple says no (a block / bot check / page
// change → { fallback: true } and the app shows the file flow, which is the way it worked before #263).
// Apple's page carries the first 300 songs of a playlist (tested: 50/50, 183/183, 300 of 450) – more than that only
// load inside Apple's own player, which we don't touch → `capped: true` and the app offers the file flow for the rest.
export const APPLE_PAGE_MAX = 300
const UA = 'GuitarPracticeTool/0.6 (personal learning project)'
const FALLBACK = "We couldn't read this link. Use a file instead."

// music.apple.com/<country>/playlist/<name>/pl.<id> (the name part is optional)
export function appleLink(link) {
  let u
  try { u = new URL(String(link || '').trim()) } catch { return null }
  if (u.protocol !== 'https:' || u.hostname !== 'music.apple.com') return null
  const m = /^\/([a-z]{2})\/playlist\/(?:[^/]+\/)?(pl\.[A-Za-z0-9-]+)$/.exec(u.pathname)
  return m ? `https://music.apple.com/${m[1]}/playlist/${m[2]}` : null
}

// The page's own data (a JSON block Apple puts in the page for its player) → [{ title, artist, album }]
export function songsFromApplePage(html) {
  const m = /<script[^>]*id="serialized-server-data"[^>]*>([\s\S]*?)<\/script>/.exec(html)
  if (!m) return null
  let data
  try { data = JSON.parse(m[1]) } catch { return null }
  const songs = []
  const walk = (o) => {
    if (Array.isArray(o)) return o.forEach(walk)
    if (!o || typeof o !== 'object') return
    if (typeof o.id === 'string' && o.id.startsWith('track-lockup') && typeof o.title === 'string' && typeof o.artistName === 'string') {
      const album = Array.isArray(o.tertiaryLinks) && typeof o.tertiaryLinks[0]?.title === 'string' ? o.tertiaryLinks[0].title : ''
      if (o.title.trim() && o.artistName.trim()) songs.push({ title: o.title.trim(), artist: o.artistName.trim(), album: album.trim() })
      return
    }
    Object.values(o).forEach(walk)
  }
  walk(data)
  return songs
}

const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

export async function readApplePlaylist(link, get = fetch) {
  const url = appleLink(link)
  if (!url) return { error: "This isn't an Apple Music playlist link. In Apple Music: your playlist → ⋯ → Share Playlist → Copy Link." }
  let res
  try {
    res = await get(url, { headers: { 'User-Agent': UA, Accept: 'text/html' }, redirect: 'follow', signal: AbortSignal.timeout(15000) })
  } catch { return { error: FALLBACK, fallback: true } }
  if (res.status === 404) return { error: "We couldn't open this playlist. Check the link – it must be a playlist you shared (⋯ → Share Playlist).", fallback: true }
  if (!res.ok) return { error: FALLBACK, fallback: true, status: res.status } // 403 / 429 / 5xx: Apple said no → we stop
  const songs = songsFromApplePage(await res.text())
  if (!songs) return { error: FALLBACK, fallback: true } // the page changed
  if (!songs.length) return { error: 'This playlist looks empty.', fallback: true }
  const csv = ['Track name,Artist name,Album', ...songs.map((s) => [s.title, s.artist, s.album].map(cell).join(','))].join('\n')
  return { csv, count: songs.length, capped: songs.length >= APPLE_PAGE_MAX }
}
