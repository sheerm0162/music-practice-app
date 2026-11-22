import { missingChords, songKey, chordSiteLink } from '../logic/songs.js'
import { bestCapo } from '../logic/capo.js'
import { useCapoSetting } from '../settings.js'

// One song in a list: status, name, chord tags (missing = red), ▶ link, 🎸 / ⭐ marks.
// Used on My Playlist, Practice and Play by Chord.
export default function SongRow({ song, knownChords, marks, setMarks, onOpenSong }) {
  const key = songKey(song)
  const m = marks[key] || {}
  const missing = missingChords(song, knownChords)
  // Not playable as written? Maybe with a capo (v0.4) → show the easy chords + "Capo N". Only if the capo switch is on.
  const { useCapo } = useCapoSetting()
  const capo = useCapo && missing && missing.length > 0 ? bestCapo(song, knownChords) : null
  const withCapo = capo && capo.missing.length === 0
  const status = missing === null ? 'none' : missing.length === 0 || withCapo ? 'canPlay' : 'notYet'

  function toggleMark(type) {
    setMarks({ ...marks, [key]: { ...m, [type]: !m[type] } })
  }

  return (
    <li className="song-row">
      <span className="song-status">{status === 'canPlay' ? '✅' : status === 'notYet' ? '🔒' : '·'}</span>
      <div className="song-info clickable" onClick={() => onOpenSong(song)} title="Open song page">
        <span className="song-title">{song.title}</span>
        <span className="song-artist">
          {song.artist}
          {song.cover && <span title={`Chords from another version: ${song.cover} – please check`}> · 🎤 {song.cover}</span>}
          {status === 'none' && ' · no chords yet'}
        </span>
        {song.chords && (
          <div className="chip-row">
            {withCapo && <span className="chip capo">Capo {capo.capo}</span>}
            {(withCapo ? capo.chords : song.chords).map((c) => (
              <span key={c} className={!withCapo && missing.includes(c) ? 'chip missing' : 'chip'}>{c}</span>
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
      <button className={m.known ? 'mark on' : 'mark'} title="I know this song" onClick={() => toggleMark('known')}>🎸</button>
      <button className={m.wish ? 'mark on' : 'mark'} title="Wishlist" onClick={() => toggleMark('wish')}>⭐</button>
    </li>
  )
}
