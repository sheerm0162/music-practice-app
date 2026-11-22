// The song data (my playlist + chord names + chord-page links + guitar marks) – decisions #45, #49.
// It is NOT built into the app any more (anyone could read it from the site's files).
// Online: it lives in the private Supabase table "app_data" (only logged-in users can read it)
//   and a copy is kept on the device, so the app still opens offline.
// On my computer (npm run dev): read straight from the ../data folder (so 🔧 Fix link changes show at once),
//   and the "Upload data" button in My Profile sends the files to the cloud.
import { supabase } from './supabase.js'

const CACHE = 'appDataCache' // device copy of the cloud data

// Read the files from ../data. Only exists under `npm run dev` – the online build has no data inside.
async function localFiles() {
  if (import.meta.env.DEV) {
    const [playlist, manualChords, autoChords, foundLinks, linkFixes, guitarMarks] = await Promise.all([
      import('../../data/playlist.txt?raw'),
      import('../../data/song-chords.json'), // 40 songs done by hand
      import('../../data/song-chords-auto.json'), // chord names read from the linked pages (tools/fetch_chords.py)
      import('../../data/song-links.json'), // chord-page links for all songs (tools/find_links.py)
      import('../../data/link-fixes.json'), // links fixed by hand ("Fix link" button)
      import('../../data/guitar-marks.json'), // recommended guitar per song (tools/guitar_marks.py, #49)
    ])
    return {
      playlist: playlist.default,
      manualChords: manualChords.default,
      autoChords: autoChords.default,
      foundLinks: foundLinks.default,
      linkFixes: linkFixes.default,
      guitarMarks: guitarMarks.default,
    }
  }
  return null
}

// Turn the 5 files into what the app uses.
// Order of trust: links you fixed > hand-made chords > auto chords.
export function buildData({ playlist, manualChords, autoChords, foundLinks, linkFixes, guitarMarks = {} }) {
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

  return { defaultPlaylistText: playlist, chordData, songLinks, guitarMarks }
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
  const local = await localFiles()
  if (local) return buildData(local)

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
  const cached = readCache()
  if (cached) return buildData(cached)
  throw new Error('no data')
}

export function clearDataCache() {
  try {
    localStorage.removeItem(CACHE)
  } catch {
    /* ignore */
  }
}

// "Upload data" button (only on my computer): send the ../data files to the cloud.
export async function uploadData() {
  const files = await localFiles()
  if (!files) throw new Error('Only works with npm run dev')
  const now = new Date().toISOString()
  const rows = Object.entries(files).map(([name, content]) => ({ name, content, updated_at: now }))
  const { error } = await supabase.from('app_data').upsert(rows)
  if (error) throw error
  return rows.length
}
