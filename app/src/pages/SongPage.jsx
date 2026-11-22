import { useState } from 'react'
import { missingChords, songKey, chordSiteLink } from '../logic/songs.js'
import ChordDiagram from '../components/ChordDiagram.jsx'
import { bestCapo } from '../logic/capo.js'
import { useCapoSetting } from '../settings.js'

// Song page: chords, link to the chord site, and your own pasted chord sheet.
export default function SongPage({ song, knownChords, marks, setMarks, sheets, setSheets, goBack }) {
  const key = songKey(song)
  const m = marks[key] || {}
  const sheet = sheets[key] || ''
  const [editing, setEditing] = useState(!sheet)
  const [draft, setDraft] = useState(sheet)
  const missing = missingChords(song, knownChords) || []
  const link = chordSiteLink(song)
  const [shownChord, setShownChord] = useState(null) // chord whose diagram is open
  const { useCapo, setUseCapo } = useCapoSetting()
  const capo = missing.length > 0 ? bestCapo(song, knownChords) : null // easier with a capo? (v0.4)

  function toggleMark(type) {
    setMarks({ ...marks, [key]: { ...m, [type]: !m[type] } })
  }

  // Fix link
  const [fixOpen, setFixOpen] = useState(false)
  const [fixUrl, setFixUrl] = useState('')
  const [fixBusy, setFixBusy] = useState(false)
  const [fixError, setFixError] = useState('')

  // Send the link to the dev server. It saves data/link-fixes.json and the app reloads with the new chords.
  async function sendFix(url) {
    setFixBusy(true)
    setFixError('')
    try {
      const res = await fetch('/api/fix-link', { method: 'POST', body: JSON.stringify({ key, url }) })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error)
      setFixOpen(false)
    } catch (e) {
      setFixError(e.message)
    } finally {
      setFixBusy(false)
    }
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
        <>
          {/* Tap a chord → see how to play it (tap again to close) */}
          <div className="chip-row">
            {song.chords.map((c) => (
              <button key={c} className={(missing.includes(c) ? 'chip big missing' : 'chip big') + (shownChord === c ? ' shown' : '')}
                onClick={() => setShownChord(shownChord === c ? null : c)}>{c}</button>
            ))}
          </div>
          <p className="muted small">Tap a chord to see how to play it.</p>

          {/* Easier with capo (v0.4): same sound, chords I know better */}
          {capo && !useCapo && (
            <p className="muted small">
              Easier with a capo.{' '}
              <button className="link-btn inline" onClick={() => setUseCapo(true)}>Turn on capo</button>
            </p>
          )}
          {capo && useCapo && (
            <div className="capo-box">
              <b>Easier with capo</b>
              <p className="muted">
                {capo.capo === 0 ? 'No capo' : `Capo on fret ${capo.capo}`} → play:
                {song.capo > 0 && ` (the chord page uses capo ${song.capo} – this replaces it)`}
              </p>
              <div className="chip-row">
                {capo.chords.map((c) => (
                  <button key={c} className={(capo.missing.includes(c) ? 'chip big missing' : 'chip big') + (shownChord === c ? ' shown' : '')}
                    onClick={() => setShownChord(shownChord === c ? null : c)}>{c}</button>
                ))}
              </div>
              {capo.missing.length > 0 ? (
                <p className="muted small">
                  {capo.missing.length} new {capo.missing.length === 1 ? 'chord' : 'chords'} instead of {missing.length}.
                </p>
              ) : (
                <p className="muted small">✅ You know all these chords!</p>
              )}
              <p className="muted small">
                Reading the chord page: {capo.translate.map((t) => `${t.from} → ${t.to}`).join(' · ')}
              </p>
            </div>
          )}

          {shownChord && <ChordDiagram key={shownChord} chord={shownChord} />}
        </>
      ) : (
        <p className="muted">No chords yet for this song.</p>
      )}

      {song.cover && (
        <p className="cover-note">🎤 Chords from another version: <b>{song.cover}</b>. Found by song name only – please check it's the right song. Wrong? Use 🔧 Fix link.</p>
      )}

      <a className="link-btn" href={link.href} target="_blank" rel="noreferrer">
        {song.url ? `▶ Play now on ${link.site}` : `🔍 Search chords on ${link.site}`}
      </a>

      {/* Fix link: paste the right Tab4u / Ultimate Guitar page. The dev server reads its chords.
          Only on your computer (npm run dev) – the online app has no server, so the button is hidden there. */}
      {!import.meta.env.DEV ? null : fixOpen ? (
        <div className="fix-box">
          <input
            className="search"
            placeholder="Paste the right Tab4u or Ultimate Guitar link…"
            value={fixUrl}
            onChange={(e) => setFixUrl(e.target.value)}
          />
          <button className="primary" disabled={fixBusy || !fixUrl.trim()} onClick={() => sendFix(fixUrl.trim())}>
            {fixBusy ? 'Reading chords…' : 'Save link'}
          </button>
          <button className="link-btn" onClick={() => setFixOpen(false)}>Cancel</button>
          {fixError && <p className="error">⚠️ {fixError}</p>}
        </div>
      ) : (
        <p>
          <button className="link-btn" onClick={() => setFixOpen(true)}>🔧 Fix link</button>
          {song.fixed && (
            <>
              {' '}<span className="muted">✔ Link fixed by you</span>{' '}
              <button className="link-btn" onClick={() => sendFix('')}>↩ Undo fix</button>
            </>
          )}
        </p>
      )}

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
