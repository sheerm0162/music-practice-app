// Loads the real data files from the project's "data" folder.
// "?raw" tells Vite: give me the file as plain text.
import playlistText from '../../data/playlist.txt?raw'
import chordData from '../../data/song-chords.json'

// The playlist we start with (the user can import a different one).
export const defaultPlaylistText = playlistText
export { chordData }
