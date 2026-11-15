// Loads the real data files from the project's "data" folder.
// "?raw" tells Vite: give me the file as plain text.
import playlistText from '../../data/playlist.txt?raw'
import manualChords from '../../data/song-chords.json' // 40 songs done by hand
import autoChords from '../../data/song-chords-auto.json' // chord names read from the linked pages (tools/fetch_chords.py)
import foundLinks from '../../data/song-links.json' // chord-page links for all songs (tools/find_links.py)
import linkFixes from '../../data/link-fixes.json' // links the user fixed by hand ("Fix link" button)

// Order of trust: links you fixed > hand-made chords > auto chords.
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

// The playlist we start with (the user can import a different one).
export const defaultPlaylistText = playlistText
export { chordData, songLinks }
