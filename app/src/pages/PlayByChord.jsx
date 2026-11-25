import { useState } from 'react'
import { nextChordsToLearn, songsWithChord, songKey } from '../logic/songs.js'
import Hero from '../components/Hero.jsx'
import Icon from '../components/Icon.jsx'
import { ChordPick } from '../components/Art.jsx'
import SongRow from '../components/SongRow.jsx'
import ChordTheory from '../components/ChordTheory.jsx'
import ChordStage from '../components/ChordStage.jsx'
import ChordDiagram from '../components/ChordDiagram.jsx'

// Play by Chord: pick a known or new chord and see the songs that use it.
// The chosen chord is kept in App, so it is still selected after visiting a song page.
export default function PlayByChord({ library, knownChords, learningChords, setChordStage, marks, setMarks, onOpenSong, chord, setChord, goBack }) {
  const [tab, setTab] = useState(chord && !knownChords.includes(chord) ? 'new' : 'known')

  const allChords = [...new Set(library.flatMap((s) => s.chords || []))].sort()
  const newChords = allChords.filter((c) => !knownChords.includes(c) && !learningChords.includes(c))
  const unlocks = nextChordsToLearn(library, knownChords, marks, learningChords).slice(0, 5)
  const isNew = chord && !knownChords.includes(chord)
  const learning = learningChords.includes(chord)
  const songs = chord ? songsWithChord(library, chord, knownChords) : []

  // A chord is picked → show it at the TOP: how to play it + its songs (no long chord list to scroll past).
  if (chord) {
    return (
      <div className="page">
        <button className="back" onClick={goBack}>← Back</button>
        <Hero tone="orange" kicker={learning ? 'Learning this chord' : isNew ? 'New chord' : 'You know this chord'} title={chord}
          sub={`${songs.length} ${songs.length === 1 ? 'song uses' : 'songs use'} it`} art={<ChordPick chord={chord} size={84} />} />
        <div className="howto">
          <span className="howto-title"><b>How to play {chord}</b> <ChordTheory chord={chord} /></span>
          <ChordDiagram key={chord} chord={chord} />
          <ChordStage chord={chord} stage={isNew ? (learning ? 'learning' : null) : 'known'} setChordStage={setChordStage} />
          {isNew && <p className="muted">Learn it first, then try the songs below.</p>}
        </div>
        <button className="link-btn" onClick={() => setChord(null)}>← Pick another chord</button>
        <h3>Songs with {chord} ({songs.length})</h3>
        <ul className="song-list">
          {songs.map((song) => (
            <SongRow key={songKey(song)} song={song} knownChords={knownChords} marks={marks} setMarks={setMarks} onOpenSong={onOpenSong} />
          ))}
        </ul>
      </div>
    )
  }

  // No chord picked yet → choose one.
  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <Hero tone="orange" kicker="Play by chord" title="Pick a chord" sub="See how to play it and which songs use it" art={<ChordPick size={84} />} />

      {unlocks.length > 0 && (
        <>
          <h3>Best chords to learn</h3>
          <div className="unlock-list">
            {unlocks.map((u) => (
              <button key={u.chord} className="unlock-row" onClick={() => { setTab('new'); setChord(u.chord) }}>
                <ChordPick chord={u.chord} size={44} />
                <span className="grow"><b>{u.chord}</b><br /><span className="muted small">unlocks {u.songs.length} {u.songs.length === 1 ? 'song' : 'songs'}</span></span>
                <Icon name="right" size={18} />
              </button>
            ))}
          </div>
        </>
      )}

      <div className="filters">
        <button className={tab === 'known' ? 'filter active' : 'filter'} onClick={() => setTab('known')}>Chords I know</button>
        {learningChords.length > 0 && <button className={tab === 'learning' ? 'filter active' : 'filter'} onClick={() => setTab('learning')}>Learning</button>}
        <button className={tab === 'new' ? 'filter active' : 'filter'} onClick={() => setTab('new')}>New chords</button>
      </div>

      <div className="chord-grid">
        {(tab === 'known' ? knownChords : tab === 'learning' ? learningChords : newChords).map((c) => (
          <button key={c} className={chord === c ? 'chord known' : 'chord'} onClick={() => setChord(c)}>{c}</button>
        ))}
      </div>
      {tab === 'known' && knownChords.length === 0 && (
        <p className="muted">You haven't marked any chords yet – go to My Chords.</p>
      )}
    </div>
  )
}
