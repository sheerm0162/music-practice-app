import { useState } from 'react'
import { missingChords, songKey, chordSiteLink } from '../logic/songs.js'

// Song page: chords, link to the chord site, and your own pasted chord sheet.
export default function SongPage({ song, knownChords, marks, setMarks, sheets, setSheets, goBack }) {
  const key = songKey(song)
  const m = marks[key] || {}
  const sheet = sheets[key] || ''
  const [editing, setEditing] = useState(!sheet)
  const [draft, setDraft] = useState(sheet)
  const missing = missingChords(song, knownChords) || []
  const link = chordSiteLink(song)

  function toggleMark(type) {
    setMarks({ ...marks, [key]: { ...m, [type]: !m[type] } })
  }

  function saveSheet() {
    setSheets({ ...sheets, [key]: draft })
    setEditing(false)
  }

  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <h2>{song.title}</h2>
      <p className="muted">
        {song.artist}
        {song.difficulty && ` · ${song.difficulty}`}
        {song.capo > 0 && ` · capo ${song.capo}`}
      </p>

      <div className="song-actions">
        <button className={m.known ? 'mark on' : 'mark'} onClick={() => toggleMark('known')}>🎸 I know this song</button>
        <button className={m.wish ? 'mark on' : 'mark'} onClick={() => toggleMark('wish')}>⭐ Wishlist</button>
      </div>

      <h3>Chords</h3>
      {song.chords ? (
        <div className="chip-row">
          {song.chords.map((c) => (
            <span key={c} className={missing.includes(c) ? 'chip big missing' : 'chip big'}>{c}</span>
          ))}
        </div>
      ) : (
        <p className="muted">No chords yet for this song.</p>
      )}

      <a className="link-btn" href={link.href} target="_blank" rel="noreferrer">
        {song.url ? `▶ Play now on ${link.site}` : `🔍 Search chords on ${link.site}`}
      </a>

      <h3>My chord sheet</h3>
      {editing ? (
        <>
          <p className="muted">Copy the chord sheet from {link.site} and paste it here. It is saved only in your browser.</p>
          <textarea
            className="sheet-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Paste chords + lyrics here…"
            rows={12}
          />
          <button className="primary" onClick={saveSheet}>Save</button>
        </>
      ) : (
        <>
          <pre className="sheet">{sheet}</pre>
          <button className="link-btn" onClick={() => setEditing(true)}>✏️ Edit sheet</button>
        </>
      )}
    </div>
  )
}
