import { useState } from 'react'
import { missingChords, songKey } from '../logic/songs.js'
import { bestCapo } from '../logic/capo.js'
import { useCapoSetting } from '../settings.js'
import SongRow from '../components/SongRow.jsx'

// Filters at the top of the list.
const FILTERS = [
  { id: 'chords', label: 'With chords' },
  { id: 'canPlay', label: '✅ Can play' },
  { id: 'capo', label: 'With capo' },
  { id: 'notYet', label: '🔒 Not yet' },
  { id: 'known', label: '🎸 I know' },
  { id: 'wish', label: '⭐ Wishlist' },
  { id: 'none', label: '🚫 No chords' },
  { id: 'all', label: 'All songs' },
]

export default function MyPlaylist({ library, knownChords, marks, setMarks, onImport, onOpenSong, goBack }) {
  const [filter, setFilter] = useState('chords')
  const [search, setSearch] = useState('')
  const { useCapo } = useCapoSetting()

  // Status of one song: can play / can play with capo / not yet / no chords.
  function status(song) {
    const missing = missingChords(song, knownChords)
    if (missing === null) return 'none'
    if (missing.length === 0) return 'canPlay'
    return useCapo && bestCapo(song, knownChords)?.missing.length === 0 ? 'capo' : 'notYet'
  }

  // Read the file the user picked and send its text up to App.
  function handleFile(event) {
    const file = event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => onImport(reader.result)
    reader.readAsText(file)
    event.target.value = '' // so the same file can be picked again
  }

  const shown = library.filter((song) => {
    const m = marks[songKey(song)] || {}
    const s = status(song)
    if (filter === 'chords' && s === 'none') return false
    if (filter === 'canPlay' && s !== 'canPlay' && s !== 'capo') return false // capo songs count as playable (#33)
    if (filter === 'capo' && s !== 'capo') return false
    if (filter === 'notYet' && s !== 'notYet') return false
    if (filter === 'known' && !m.known) return false
    if (filter === 'wish' && !m.wish) return false
    if (filter === 'none' && s !== 'none') return false
    const q = search.trim().toLowerCase()
    return !q || (song.title + ' ' + song.artist).toLowerCase().includes(q)
  })

  return (
    <div className="page">
      <h2>🎵 My Playlist</h2>
      <p className="muted">{library.length} songs</p>

      {onImport && ( // hidden in the demo (#46) – it has chords only for the sample songs
        <label className="import-btn">
          📥 Import playlist (TuneMyMusic .csv or Apple Music .txt)
          <input type="file" accept=".csv,.txt" onChange={handleFile} hidden />
        </label>
      )}

      <div className="filters">
        {FILTERS.filter((f) => f.id !== 'capo' || useCapo).map((f) => (
          <button
            key={f.id}
            className={filter === f.id ? 'filter active' : 'filter'}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <input
        className="search"
        placeholder="Search song or artist…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <p className="muted">{shown.length} shown</p>

      <ul className="song-list">
        {shown.slice(0, 200).map((song) => (
          <SongRow
            key={songKey(song)}
            song={song}
            knownChords={knownChords}
            marks={marks}
            setMarks={setMarks}
            onOpenSong={onOpenSong}
          />
        ))}
      </ul>
      {shown.length > 200 && <p className="muted">Showing first 200 – use search to find more.</p>}
    </div>
  )
}
