// Loads the real data files from the project's "data" folder.
// "?raw" tells Vite: give me the file as plain text.
import playlistText from '../../data/playlist.txt?raw'
import chordData from '../../data/song-chords.json'
import { parsePlaylist, buildLibrary } from './logic/songs.js'

export const library = buildLibrary(parsePlaylist(playlistText), chordData)
