// Loads the real data files from the project's "data" folder.
// "?raw" tells Vite: give me the file as plain text.
import playlistText from '../../data/playlist.txt?raw'
import manualChords from '../../data/song-chords.json' // 40 songs done by hand
import autoChords from '../../data/song-chords-auto.json' // chord names read from the linked pages (tools/fetch_chords.py)
import songLinks from '../../data/song-links.json' // chord-page links for all songs (tools/find_links.py)

// Hand-made chords win; auto chords fill in the rest.
const manualKeys = new Set(manualChords.songs.map((s) => s.title + '|' + s.artist))
const chordData = {
  songs: [...manualChords.songs, ...autoChords.songs.filter((s) => !manualKeys.has(s.title + '|' + s.artist))],
}

// The playlist we start with (the user can import a different one).
export const defaultPlaylistText = playlistText
export { chordData, songLinks }
