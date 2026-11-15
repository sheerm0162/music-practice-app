import { useState } from 'react'
import { missingChords, songKey, chordSiteLink } from '../logic/songs.js'

// Filters at the top of the list.
const FILTERS = [
  { id: 'chords', label: 'With chords' },
  { id: 'canPlay', label: '✅ Can play' },
  { id: 'notYet', label: '🔒 Not yet' },
  { id: 'known', label: '🎸 I know' },
  { id: 'wish', label: '⭐ Wishlist' },
  { id: 'all', label: 'All songs' },
]

export default function MyPlaylist({ library, knownChords, marks, setMarks, onImport, onOpenSong, goBack }) {
  const [filter, setFilter] = useState('chords')
  const [search, setSearch] = useState('')

  // Status of one song: can play / not yet / no chords.
  function status(song) {
    const missing = missingChords(song, knownChords)
    if (missing === null) return 'none'
    return missing.length === 0 ? 'canPlay' : 'notYet'
  }

  // Turn "I know this song" or "Wishlist" on/off for a song.
  function toggleMark(song, type) {
    const key = songKey(song)
    const current = marks[key] || {}
    setMarks({ ...marks, [key]: { ...current, [type]: !current[type] } })
  }

  // Read the file the user picked and send its text up to App.
  function handleFile(event) {
    const file = event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => onImport(reader.result)
    reader.readAsText(file)
  }

  const shown = library.filter((song) => {
    const m = marks[songKey(song)] || {}
    const s = status(song)
    if (filter === 'chords' && s === 'none') return false
    if (filter === 'canPlay' && s !== 'canPlay') return false
    if (filter === 'notYet' && s !== 'notYet') return false
    if (filter === 'known' && !m.known) return false
    if (filter === 'wish' && !m.wish) return false
    const q = search.trim().toLowerCase()
    return !q || (song.title + ' ' + song.artist).toLowerCase().includes(q)
  })

  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <h2>🎵 My Playlist</h2>
      <p className="muted">{library.length} songs</p>

      <label className="import-btn">
        📥 Import playlist (.txt from Apple Music)
        <input type="file" accept=".txt" onChange={handleFile} hidden />
      </label>

      <div className="filters">
        {FILTERS.map((f) => (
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
        {shown.slice(0, 200).map((song) => {
          const m = marks[songKey(song)] || {}
          const s = status(song)
          const missing = missingChords(song, knownChords)
          return (
            <li key={songKey(song)} className="song-row">
              <span className="song-status">{s === 'canPlay' ? '✅' : s === 'notYet' ? '🔒' : '·'}</span>
              <div className="song-info clickable" onClick={() => onOpenSong(song)} title="Open song page">
                <span className="song-title">{song.title}</span>
                <span className="song-artist">
                  {song.artist}
                  {s === 'none' && ' · no chords yet'}
                </span>
                {song.chords && (
                  <div className="chip-row">
                    {song.chords.map((c) => (
                      <span key={c} className={missing.includes(c) ? 'chip missing' : 'chip'}>{c}</span>
                    ))}
                  </div>
                )}
              </div>
              {/* ▶ opens the exact chord page. Songs without a saved page get 🔍 (a search on the site). */}
              <a
                className="play-btn"
                href={chordSiteLink(song).href}
                target="_blank"
                rel="noreferrer"
                title={song.url ? 'Play now – open chords + lyrics' : 'Search chords for this song'}
              >
                {song.url ? '▶' : '🔍'}
              </a>
              <button
                className={m.known ? 'mark on' : 'mark'}
                title="I know this song"
                onClick={() => toggleMark(song, 'known')}
              >🎸</button>
              <button
                className={m.wish ? 'mark on' : 'mark'}
                title="Wishlist"
                onClick={() => toggleMark(song, 'wish')}
              >⭐</button>
            </li>
          )
        })}
      </ul>
      {shown.length > 200 && <p className="muted">Showing first 200 – use search to find more.</p>}
    </div>
  )
}
