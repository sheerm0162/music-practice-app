import { useEffect, useState } from 'react'
import { suggestSongs } from '../data.js'
import { missingChords } from '../logic/songs.js'

// "Songs you can play" from the shared library (#196): play now / 1 chord away, my artists first. Add = into my playlist.
// mode = 'soon' (default) / 'now' / 'easy' (#204) · first = how many show before "Show more"
export default function LibrarySuggestions({ knownChords, library, onAdd, mode = 'soon', first = 6 }) {
  const [songs, setSongs] = useState(null) // null = loading
  const [error, setError] = useState(false)
  const [added, setAdded] = useState(() => new Set())
  const [show, setShow] = useState(first)
  useEffect(() => {
    let on = true
    suggestSongs({ knownChords, library, missingChords, mode }).then((s) => on && setSongs(s), () => on && setError(true))
    return () => { on = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- once per opening, so the list doesn't jump while adding
  if (error) return <p className="muted small">Couldn't load suggestions now. Try again later.</p>
  if (!songs) return <p className="muted small">Looking for songs you can play…</p>
  if (!songs.length) return <p className="muted small">No songs to suggest yet – learn a few more chords and look again.</p>
  return (
    <div className="suggest">
      <ul className="suggest-list">
        {songs.slice(0, show).map((s) => {
          const id = s.title + '|' + s.artist
          const done = added.has(id)
          return (
            <li key={id}>
              <div className="suggest-name">
                <b dir="auto">{s.title}</b>
                <span className="muted small" dir="auto">{s.artist}{s.mineArtist && <span className="suggest-mine"> · ♥ your artist</span>}</span>
                {mode !== 'now' && <span className="small suggest-need">{s.missing.length === 0 ? 'You can play it' : `Learn ${s.missing.join(', ')}`}</span>}
              </div>
              <button className={done ? 'link-btn' : 'primary'} disabled={done} onClick={() => { onAdd(s); setAdded(new Set(added).add(id)) }}>
                {done ? 'Added' : 'Add'}
              </button>
            </li>
          )
        })}
      </ul>
      {songs.length > show && <button className="link-btn" onClick={() => setShow(show + first)}>Show {Math.min(first, songs.length - show)} more</button>}
    </div>
  )
}
