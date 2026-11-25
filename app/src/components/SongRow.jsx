import { missingChords, songKey, chordSiteLink } from '../logic/songs.js'
import { bestCapo } from '../logic/capo.js'
import { useCapoSetting, useGuitarSetting } from '../settings.js'
import { canFrame } from '../logic/frame.js'
import { recommendedGuitar, guitarMark } from '../logic/guitar.js'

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
  // Recommended guitar (v0.5): in lists, show the mark only when it's NOT my guitar (less noise).
  const { guitar, overrides } = useGuitarSetting()
  const rec = recommendedGuitar(song, key, overrides)
  const showGuitar = rec && !rec.soft && rec.type !== guitar // soft marks only on the song page (#50)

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
          {showGuitar && <span className="guitar-tag" title={guitarMark(rec.type)}> · {rec.type === 'electric' ? '⚡ electric' : '🪕 classical'}</span>}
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
      {/* ▶ Tab4u song → our song page with the chords open (#67). Other sites → the exact chord page. Songs without a saved page get 🔍 (a search on the site). */}
      {canFrame(song) ? (
        <button className="play-btn" title="Play now – chords + lyrics" onClick={() => onOpenSong({ ...song, play: true })}>▶</button>
      ) : <a
        className="play-btn"
        href={chordSiteLink(song).href}
        target="_blank"
        rel="noreferrer"
        title={song.url ? 'Play now – open chords + lyrics' : 'Search chords for this song'}
      >
        {song.url ? '▶' : '🔍'}
      </a>}
      <button className={m.known ? 'mark on' : 'mark'} title="I know this song" onClick={() => toggleMark('known')}>🎸</button>
      <button className={m.wish ? 'mark on' : 'mark'} title="Wishlist" onClick={() => toggleMark('wish')}>⭐</button>
    </li>
  )
}
