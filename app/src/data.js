// The song data (my playlist + chord names + chord-page links + guitar marks) – decisions #45, #49.
// It is NOT built into the app any more (anyone could read it from the site's files).
// Online: it lives in the private Supabase table "app_data" (only logged-in users can read it)
//   and a copy is kept on the device, so the app still opens offline.
// On my computer (npm run dev): read straight from the ../data folder (so 🔧 Fix link changes show at once),
//   and the "Upload data" button in My Profile sends the files to the cloud.
import { supabase } from './supabase.js'
import { buildAliases, lookupKeys, originalKeys } from './logic/match.js'
import { soundRows } from './logic/soundkey.js'

const CACHE = 'appDataCache' // device copy of the cloud data
const LOOKUP = 'songLookupCache' // device copy of the chords found for my own playlist (#61)

// Read the files from ../data. Only exists under `npm run dev` – the online build has no data inside.
async function localFiles() {
  if (import.meta.env.DEV) {
    const [playlist, manualChords, autoChords, foundLinks, linkFixes, guitarMarks, isrcs] = await Promise.all([
      import('../../data/playlist.txt?raw'),
      import('../../data/song-chords.json'), // 40 songs done by hand
      import('../../data/song-chords-auto.json'), // chord names read from the linked pages (tools/fetch_chords.py)
      import('../../data/song-links.json'), // chord-page links for all songs (tools/find_links.py)
      import('../../data/link-fixes.json'), // links fixed by hand ("Fix link" button)
      import('../../data/guitar-marks.json'), // recommended guitar per song (tools/guitar_marks.py, #49)
      import('../../data/isrc.json'), // recording code per song (tools/add_isrc.mjs, #53)
    ])
    return {
      playlist: playlist.default,
      manualChords: manualChords.default,
      autoChords: autoChords.default,
      foundLinks: foundLinks.default,
      linkFixes: linkFixes.default,
      guitarMarks: guitarMarks.default,
      isrcs: isrcs.default,
    }
  }
  return null
}

// Turn the 5 files into what the app uses.
// Order of trust: links you fixed > hand-made chords > auto chords.
export function buildData({ playlist, manualChords, autoChords, foundLinks, linkFixes, guitarMarks = {}, isrcs = {} }) {
  const fixedSongs = Object.entries(linkFixes).map(([key, fix]) => {
    const [title, artist] = key.split('|')
    return { title, artist, ...fix, fixed: true }
  })
  const fixedKeys = new Set(Object.keys(linkFixes))
  const manual = manualChords.songs.filter((s) => !fixedKeys.has(s.title + '|' + s.artist))
  const manualKeys = new Set(manual.map((s) => s.title + '|' + s.artist))
  const chordData = {
    songs: [
      ...fixedSongs,
      ...manual,
      ...autoChords.songs.filter((s) => !fixedKeys.has(s.title + '|' + s.artist) && !manualKeys.has(s.title + '|' + s.artist)),
    ],
  }
  // A fixed link replaces the found one (and is never a 🎤 "other version").
  const songLinks = { ...foundLinks }
  for (const [key, fix] of Object.entries(linkFixes)) songLinks[key] = { site: fix.site, url: fix.url }

  const aliases = buildAliases(new Set([...chordData.songs.map((s) => s.title + '|' + s.artist), ...Object.keys(songLinks)]), isrcs)
  return { defaultPlaylistText: playlist, chordData, songLinks, guitarMarks, aliases, isrcs }
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE))
  } catch {
    return null
  }
}

// Get the data after login. Cloud first; no internet → the device copy.
export async function loadData() {
  // On my computer: my files – but only for an admin (me). A new test account gets the real new-user flow (#128),
  // like online, where only admins can read app_data.
  const local = await localFiles()
  if (local && (await isAdmin())) return buildData(local)

  // Offline: don't even try (it would wait ~30 seconds) – use the device copy (#48)
  const { data, error } = navigator.onLine ? await supabase.from('app_data').select('name, content') : { error: 'offline' }
  if (!error && data.length > 0) {
    const files = Object.fromEntries(data.map((row) => [row.name, row.content]))
    try {
      localStorage.setItem(CACHE, JSON.stringify(files))
    } catch {
      /* storage full / blocked – fine, just no offline copy */
    }
    return buildData(files)
  }
  // Logged in but not the admin: no files – this user has only their own imported playlist (#61).
  if (!error) return personalData()
  const cached = readCache()
  if (cached) return buildData(cached)
  if (readLookup()) return personalData() // offline
  throw new Error('no data')
}

// Am I an admin? (app_admins shows each user only their own row)
async function isAdmin() {
  if (!navigator.onLine) return true // offline on my computer = me working on the app
  const { data, error } = await supabase.from('app_admins').select('user_id').limit(1)
  return !error && data.length > 0
}

export function clearDataCache() {
  try {
    localStorage.removeItem(CACHE)
    localStorage.removeItem(LOOKUP)
  } catch {
    /* ignore */
  }
}

// ---- A user's own playlist (#61): ask the shared chord list only about MY songs ----
function readLookup() {
  try {
    return JSON.parse(localStorage.getItem(LOOKUP))
  } catch {
    return null
  }
}

function personalData() {
  try {
    if (!readLookup()) localStorage.setItem(LOOKUP, '{}')
  } catch {
    /* storage blocked */
  }
  return { personal: true, defaultPlaylistText: null, ...fromRows(readLookup() || {}) }
}

// { "title|artist": content } → the same shape as buildData
function fromRows(rows) {
  const songs = []
  const songLinks = {}
  const guitarMarks = {}
  for (const [key, c] of Object.entries(rows)) {
    const cut = key.lastIndexOf('|')
    if (c.chords) songs.push({ title: key.slice(0, cut), artist: key.slice(cut + 1), ...c })
    if (c.link) songLinks[key] = c.link
    if (c.guitarMark) guitarMarks[key] = c.guitarMark
  }
  return { chordData: { songs }, songLinks, guitarMarks }
}

// onPart(percent, result so far) is called after every part, so songs can appear while the rest is checked (#106).
export async function lookupSongs(songs, onPart) {
  // exact name, ISRC, cleaned name, sound key (#155) + (#246) a remix's original song
  const keys = [...new Set(songs.flatMap((s) => [...lookupKeys(s), ...originalKeys(s)]))]
  const found = {}
  // Keep the answer under MY song's name. Best match that has chords wins (else a link only).
  const result = () => {
    const rows = {}
    for (const song of songs) {
      const hits = lookupKeys(song).map((k) => found[k]).filter(Boolean)
      let best = hits.find((c) => c.chords)
      // (#246) the version itself has no chords → the original song's chords, marked as such
      if (!best) { const o = originalKeys(song).map((k) => found[k]).find((c) => c?.chords); if (o) best = { ...o, fromOriginal: true } }
      best ||= hits[0]
      if (best) rows[song.title + '|' + song.artist] = best
    }
    return { rows, ...fromRows(rows) }
  }
  for (let i = 0; i < keys.length; i += 500) {
    const { data, error } = await supabase.rpc('lookup_songs', { keys: keys.slice(i, i + 500) })
    if (error) throw error
    for (const row of data) found[row.key] = row.content
    onPart?.(Math.round((Math.min(i + 500, keys.length) / keys.length) * 100), result())
  }
  return result()
}

// Songs that came back without chords → the search list (#136, supabase/05-song-requests.sql).
// Only the song name goes there – not who asked. Fails quietly (e.g. the SQL wasn't run yet).
const noChords = (songs, rows) => songs.filter((s) => !rows[s.title + '|' + s.artist]?.chords && s.title && s.artist).slice(0, 1000)

// The search list's names for my songs without chords (key = title|artist, each cut to 200 letters like the SQL) (#180)
export function missingKeys(songs, rows) {
  return noChords(songs, rows).map((s) => [...s.title].slice(0, 200).join('') + '|' + [...s.artist].slice(0, 200).join(''))
}

// (#207) Songs the online search already finished (found or not) – remembered on this device so the app doesn't
// search them again on every open. Found ones come back with chords from the shared list anyway.
const SEARCHED = 'searchedKeys2' // (#283) new name: the old list held songs that were never really searched
export function searchedKeys() {
  try { return new Set(JSON.parse(localStorage.getItem(SEARCHED) || '[]')) } catch { return new Set() }
}
export function rememberSearched(keys) {
  if (!keys.size) return
  try { localStorage.setItem(SEARCHED, JSON.stringify([...new Set([...searchedKeys(), ...keys])].slice(-5000))) } catch { /* full – fine */ }
}
// (#207) Resolves when the app is on screen (right away if it is)
export function onScreen() {
  if (!document.hidden) return Promise.resolve()
  return new Promise((ok) => {
    const go = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', go); ok() } }
    document.addEventListener('visibilitychange', go)
  })
}

export async function requestMissing(songs, rows) {
  const missing = noChords(songs, rows).map(({ title, artist, isrc, album }) => ({ title, artist, isrc: isrc || null, album: album || null }))
  if (!missing.length) return 0
  const { error } = await supabase.rpc('request_songs', { songs: missing })
  if (error) {
    console.warn('request_songs failed', error)
    try { localStorage.setItem('pyl:request-error', new Date().toISOString() + ' ' + (error.message || error.code || 'error')) } catch { /* fine */ }
  }
  return missing.length
}

export function saveLookup(rows) {
  try {
    localStorage.setItem(LOOKUP, JSON.stringify(rows))
  } catch {
    /* storage full / blocked – fine, just no offline copy */
  }
}

// My files → one row per song for the shared chord list.
// extra = songs found for other users (data/shared-chords.json, tools/find_missing.py)
export function sharedRows(files, extra = []) {
  const isrcs = { ...Object.fromEntries(extra.filter((s) => s.isrc).map((s) => [s.title + '|' + s.artist, s.isrc])), ...files.isrcs }
  const autoChords = { songs: [...files.autoChords.songs, ...extra] } // my own songs come first
  const { chordData, songLinks, guitarMarks, aliases } = buildData({ ...files, autoChords, isrcs })
  const rows = {}
  for (const { title, artist, chords, capo, difficulty, url, site } of chordData.songs) {
    rows[title + '|' + artist] ||= { chords, capo, difficulty, url, site }
  }
  for (const [key, l] of Object.entries(songLinks)) {
    if (l.url) (rows[key] ||= {}).link = { site: l.site, url: l.url, cover: l.cover, matchedArtist: l.matchedArtist }
  }
  for (const [key, m] of Object.entries(guitarMarks)) (rows[key] ||= {}).guitarMark = m
  // The same song under its other names (ISRC / cleaned name)
  for (const [alias, key] of Object.entries(aliases)) if (rows[key]) rows[alias] = rows[key]
  return rows
}

// "Upload data" button (only on my computer): send the ../data files to the cloud.
export async function uploadData() {
  const files = await localFiles()
  if (!files) throw new Error('Only works with npm run dev')
  const now = new Date().toISOString()
  const rows = Object.entries(files).map(([name, content]) => ({ name, content, updated_at: now }))
  const { error } = await supabase.from('app_data').upsert(rows)
  if (error) throw error
  // The shared chord list for other users (#61)
  // Read fresh from this computer (#136: the search tool may have just added songs)
  const extra = import.meta.env.DEV ? (await fetch('/api/song-search/shared').then((r) => r.json())).songs : []
  const shared = Object.entries(sharedRows(files, extra)).map(([key, content]) => ({ key, content, updated_at: now }))
  for (let i = 0; i < shared.length; i += 300) {
    const { error } = await supabase.from('song_chords').upsert(shared.slice(i, i + 300))
    if (error) throw error
  }
  // Hebrew songs under their sound key (#155): my files + the songs the online search found (#137)
  const all = shared.map((r) => [r.key, r.content])
  for (let from = 0; ; from += 1000) {
    const { data, error: e } = await supabase.from('song_chords').select('key, content').range(from, from + 999)
    if (e) throw e
    all.push(...data.map((r) => [r.key, r.content]))
    if (data.length < 1000) break
  }
  const more = Object.entries(soundRows(all)).map(([key, content]) => ({ key, content, updated_at: now }))
  for (let i = 0; i < more.length; i += 300) {
    const { error } = await supabase.from('song_chords').upsert(more.slice(i, i + 300))
    if (error) throw error
  }
  return { files: rows.length, songs: shared.length + more.length }
}

// Songs from the shared library I can play now, or with 1 more chord (#196, supabase/07-suggest-songs.sql).
// The server sends up to 40 (my artists first); here: same rules as the app (missingChords), no songs I already have.
// mode (#204): 'now' = only songs I can play now · 'easy' = songs with only easy chords (I know no chords yet) · 'soon' = 1 chord away (3 when I know under 3)
export async function suggestSongs({ knownChords, library, missingChords, mode = 'soon' }) {
  const maxMissing = mode === 'now' ? 0 : mode === 'easy' ? 3 : knownChords.length >= 3 ? 1 : 3
  const mine = new Set(library.map((s) => (s.title + '|' + s.artist).toLowerCase()))
  const myLinks = new Set(library.map((s) => s.url || s.link?.url).filter(Boolean))
  const artists = [...new Set(library.map((s) => s.artist.toLowerCase()))].slice(0, 500)
  const { data, error } = await supabase.rpc('suggest_songs', { known: knownChords.slice(0, 200), artists, max_missing: maxMissing })
  if (error) throw error
  const seen = new Set()
  const out = []
  for (const row of data || []) {
    const cut = row.key.lastIndexOf('|')
    const song = { ...row.content, title: row.key.slice(0, cut), artist: row.key.slice(cut + 1) }
    const id = (song.title + '|' + song.artist).toLowerCase()
    const link = song.url || song.link?.url
    if (mine.has(id) || seen.has(id) || (link && (myLinks.has(link) || seen.has(link)))) continue
    seen.add(id)
    if (link) seen.add(link)
    const missing = missingChords(song, knownChords)
    if (!missing || missing.length > maxMissing) continue
    out.push({ ...song, missing, mineArtist: artists.includes(song.artist.toLowerCase()) })
  }
  const EASY = ['C', 'D', 'E', 'G', 'A', 'Am', 'Em', 'Dm'] // the same order as the SQL: easy chords to learn first
  const hard = (s) => s.missing.filter((c) => !EASY.includes(c)).length
  // (#219) fewest new chords first (1 chord away before 2), then my artists – with Am + Em, 'Learn G' songs come before 'Learn C, D'
  if (mode === 'easy') return out.filter((s) => hard(s) === 0).sort((a, b) => a.missing.length - b.missing.length || b.mineArtist - a.mineArtist)
  return out.sort((a, b) => hard(a) - hard(b) || a.missing.length - b.missing.length || b.mineArtist - a.mineArtist) // (#226) fewer new chords first
}
