// YouTube / YouTube Music playlist link → song list (#147), with the official YouTube Data API (free key, read-only).
// Only public / unlisted playlists. Used by api/youtube-playlist.js (online) and the dev server (localhost).

export const MAX_SONGS = 1000

// The playlist id from any YouTube link: music.youtube.com/playlist?list=…, youtube.com/watch?v=…&list=…, youtu.be/…?list=…
export function playlistId(link) {
  let url
  try { url = new URL(String(link).trim()) } catch { return { error: 'Paste a YouTube or YouTube Music playlist link.' } }
  if (!/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(url.hostname)) return { error: 'Paste a YouTube or YouTube Music playlist link.' }
  const id = url.searchParams.get('list') || ''
  if (/^(LM|WL|LL)/.test(id)) return { error: '"Liked music" is private. Make a playlist from your songs (Public or Unlisted) and paste its link.' }
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(id)) return { error: "This link isn't a playlist. In YouTube Music: open the playlist → Share → Copy link." }
  if (id.startsWith('RD')) return { error: 'This is a YouTube "mix", not a playlist. Paste the link of one of your playlists.' }
  return { id }
}

const NOISE = /\s*[([](?:[^)\]]*?\b(?:official|video|audio|lyrics?|lyric video|hd|4k|mv|visuali[sz]er|clip|קליפ|רשמי|מילים)\b[^)\]]*)[)\]]/gi
const tidy = (s) => s.replace(NOISE, '').replace(/\s+/g, ' ').trim()

// One video → { title, artist }. "Artist - Topic" channels (YouTube Music) = the cleanest.
export function songFrom(videoTitle, channel = '') {
  const title = tidy(videoTitle)
  const topic = /^(.*) - Topic$/.exec(channel)
  if (topic) return { title, artist: topic[1].trim() }
  const JUNK_PART = /^(?:official.*|.*\b(?:video|audio|lyrics?|clip)\b.*|קליפ.*|.*רשמי.*|מילים.*|prod\..*)$/i
  const parts = title.split(/\s+[-–—|]\s+/).filter((p, i) => i === 0 || !JUNK_PART.test(p.trim()))
  if (parts.length >= 2) return { artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() }
  return { title, artist: channel.replace(/VEVO$/i, '').replace(/\s*(official|רשמי)\s*$/i, '').trim() }
}

const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

// The whole playlist (up to MAX_SONGS) as the same CSV the file import uses
export async function readPlaylist(link, key) {
  const { id, error } = playlistId(link)
  if (error) return { error }
  const songs = []
  let page = ''
  do {
    const q = new URLSearchParams({ part: 'snippet', maxResults: '50', playlistId: id, key, ...(page && { pageToken: page }) })
    const res = await fetch('https://www.googleapis.com/youtube/v3/playlistItems?' + q, { signal: AbortSignal.timeout(15000) })
    const data = await res.json()
    if (!res.ok) {
      const why = data?.error?.errors?.[0]?.reason || ''
      if (res.status === 404 || why === 'playlistNotFound') return { error: "We couldn't open this playlist. Make sure it's Public or Unlisted (not Private)." }
      return { error: 'YouTube said no (' + (why || res.status) + '). Try again later.' }
    }
    for (const item of data.items || []) {
      const s = item.snippet || {}
      if (!s.title || /^(Deleted|Private) video$/i.test(s.title)) continue
      const song = songFrom(s.title, s.videoOwnerChannelTitle || '')
      if (song.title && song.artist) songs.push(song)
    }
    page = data.nextPageToken || ''
  } while (page && songs.length < MAX_SONGS)
  if (!songs.length) return { error: 'This playlist is empty (or all its videos are private).' }
  const csv = ['Track name,Artist name', ...songs.slice(0, MAX_SONGS).map((s) => [s.title, s.artist].map(cell).join(','))].join('\n')
  return { csv, count: Math.min(songs.length, MAX_SONGS) }
}
