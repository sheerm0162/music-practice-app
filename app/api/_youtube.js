// YouTube / YouTube Music playlist link → song list (#147), with the official YouTube Data API (free key, read-only).
// Only public / unlisted playlists. Used by api/youtube-playlist.js (online) and the dev server (localhost).

import { createClient } from '@supabase/supabase-js'
import { artistScore, ARTIST_MIN } from './_tab4u.js'
import { lookupKeys } from '../src/logic/match.js'

export const MAX_SONGS = 1000

// The playlist id from any YouTube link: music.youtube.com/playlist?list=…, youtube.com/watch?v=…&list=…, youtu.be/…?list=…
export function playlistId(link) {
  let url
  try { url = new URL(String(link).trim()) } catch { return { error: 'Paste a YouTube or YouTube Music playlist link.' } }
  if (!/(^|\.)youtube\.com$|(^|\.)youtu\.be$/.test(url.hostname)) return { error: 'Paste a YouTube or YouTube Music playlist link.' }
  const id = url.searchParams.get('list') || ''
  if (/^(LM|WL|LL)/.test(id)) return { error: '"Liked music" is private. Make a playlist from your songs (Public or Unlisted) and paste its link.' }
  // (#189) mixes first: their ids (RD…) can be short, and the "isn't a playlist" text confused Sheer
  if (id.startsWith('RD')) return { error: 'This is a YouTube "mix" that YouTube made for you, and YouTube doesn\'t let apps read mixes. Save the songs to one of your playlists (Public or Unlisted) and paste that link.' }
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(id)) return { error: "This link isn't a playlist. In YouTube Music: open the playlist → Share → Copy link." }
  return { id }
}

const NOISE = /\s*[([](?:[^)\]]*?\b(?:official|video|audio|lyrics?|lyric video|hd|4k|mv|visuali[sz]er|clip|קליפ|רשמי|מילים)\b[^)\]]*)[)\]]/gi
const tidy = (s) => s.replace(NOISE, '').replace(/\s+/g, ' ').trim()

const channelName = (c) => c.replace(/VEVO$/i, '').replace(/\s*(official|רשמי)\s*$/i, '').trim()

// One video → { title, artist }. "Artist - Topic" channels (YouTube Music) = the cleanest.
// "A - B" titles (#183): A is usually the artist, but "Song - Artist" is common too (many Hebrew clips).
//   1. the channel's name matches one part → that part is the artist
//   2. still unsure → `other` keeps the swapped order; readPlaylist picks the order we already have chords for
export function songFrom(videoTitle, channel = '') {
  const title = tidy(videoTitle)
  const topic = /^(.*) - Topic$/.exec(channel)
  if (topic) return { title, artist: topic[1].trim() }
  // (#224, name check) '| HD' / '4K' parts are junk too; a Hebrew song NAME can start with 'מילים' ('מילים ודמעות') –
  // only 'מילים' alone or 'מילים: …' (the lyricist credit) is junk
  const JUNK_PART = /^(?:official.*|.*\b(?:video|audio|lyrics?|clip)\b.*|hd|hq|4k|mv|קליפ.*|.*רשמי.*|מילים(?:\s*:.*)?|prod\..*)$/i
  const parts = title.split(/\s+[-–—|]\s+/).filter((p, i) => i === 0 || !JUNK_PART.test(p.trim()))
  if (parts.length >= 2) {
    const a = parts[0].trim()
    const b = parts.slice(1).join(' - ').trim()
    if (parts.length > 2) return { artist: a, title: b }
    const ch = channelName(channel)
    const sa = ch ? artistScore(a, ch) : 0
    const sb = ch ? artistScore(b, ch) : 0
    if (sb >= ARTIST_MIN && sb > sa) return { artist: b, title: a }
    if (sa >= ARTIST_MIN) return { artist: a, title: b }
    return { artist: a, title: b, other: { artist: b, title: a } }
  }
  return { title, artist: channelName(channel) }
}

// 2. For the songs still unsure: the order that's already in the shared chord list wins.
// known(keys) → the keys we have (asked as the logged-in user, through lookup_songs – max 500 at a time).
export async function pickOrder(songs, known) {
  const unsure = songs.filter((s) => s.other)
  if (!known || !unsure.length) return
  const keys = [...new Set(unsure.flatMap((s) => [...lookupKeys(s), ...lookupKeys(s.other)]))]
  const have = new Set()
  for (let i = 0; i < keys.length; i += 500) for (const k of await known(keys.slice(i, i + 500))) have.add(k)
  for (const s of unsure) {
    if (!lookupKeys(s).some((k) => have.has(k)) && lookupKeys(s.other).some((k) => have.has(k))) Object.assign(s, s.other)
  }
}

// known() for readPlaylist: asks Supabase as the user (their login token + the PUBLIC key, like the app does)
const SUPABASE_URL = 'https://kqsnwjtmtpkldgxmgzev.supabase.co'
const PUBLIC_KEY = 'sb_publishable_-IU4GDaanF1wk-Zs8WVGKQ_RHYEkpGD' // public on purpose – same as src/supabase.js
export function knownFor(token) {
  if (!token) return null
  const db = createClient(SUPABASE_URL, PUBLIC_KEY, { auth: { persistSession: false }, global: { headers: { Authorization: 'Bearer ' + token } } })
  return async (keys) => {
    const { data, error } = await db.rpc('lookup_songs', { keys })
    if (error) throw error
    return (data || []).map((r) => r.key)
  }
}

const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`

// The whole playlist (up to MAX_SONGS) as the same CSV the file import uses
export async function readPlaylist(link, key, known = null) {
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
  try {
    await pickOrder(songs, known)
  } catch (e) {
    console.error('youtube: order check failed – keeping the first guess', e.message) // the import still works
  }
  const csv = ['Track name,Artist name', ...songs.slice(0, MAX_SONGS).map((s) => [s.title, s.artist].map(cell).join(','))].join('\n')
  return { csv, count: Math.min(songs.length, MAX_SONGS) }
}
