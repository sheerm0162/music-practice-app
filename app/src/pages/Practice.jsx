import { stageOf } from '../logic/songbook.js'
import TodayCard from '../components/TodayCard.jsx'
import { useState } from 'react'
import { playableSongs, nextChordsToLearn, songKey } from '../logic/songs.js'
import SongRow from '../components/SongRow.jsx'
import { playableWithCapo } from '../logic/capo.js'
import { useCapoSetting } from '../settings.js'

const LEVEL = { easy: 1, medium: 2, hard: 3 }

// Practice screen: recommendations + best next chord + "Play by chord".
export default function Practice({ library, knownChords, marks, setMarks, onOpenSong, goTo, goBack, plan, onToggleStep }) {
  // NEW songs I can play: playable, and not marked "I know this song". Easiest first.
  // Also songs I can play with a capo (v0.4) – after the no-capo ones of the same level.
  const { useCapo } = useCapoSetting()
  const capoSongs = new Set(useCapo ? playableWithCapo(library, knownChords) : [])
  const recommended = [...playableSongs(library, knownChords), ...capoSongs]
    .filter((s) => !['known', 'learning'].includes(stageOf(marks[songKey(s)])))
    .sort((a, b) => (LEVEL[a.difficulty] || 9) - (LEVEL[b.difficulty] || 9) || capoSongs.has(a) - capoSongs.has(b))

  // Songs I marked "I know this song".
  const knownSongs = library.filter((s) => (marks[songKey(s)] || {}).known)

  const learningSongs = library.filter((s) => stageOf(marks[songKey(s)]) === 'learning')

  const [tab, setTab] = useState('new') // 'new' or 'known'
  const best = nextChordsToLearn(library, knownChords)[0]

  return (
    <div className="page">
      <h2>Practice</h2>

      <TodayCard plan={plan} library={library} onToggle={onToggleStep} onOpenSong={onOpenSong} onOpenChord={(c) => goTo('byChord', c)} />

      {best && (
        <button className="unlock-card" onClick={() => goTo('byChord', best.chord)}>
          <span className="unlock-title">Learn {best.chord}, unlock {best.songs.length} songs</span>
          <span className="menu-sub">{best.songs.map((s) => s.title).slice(0, 3).join(' · ')}{best.songs.length > 3 ? ' …' : ''}</span>
        </button>
      )}

      <button className="menu-card" onClick={() => goTo('byChord')}>
        <span className="menu-title">Play by chord</span>
        <span className="menu-sub">Pick a chord you know or a new one</span>
      </button>

      <div className="filters">
        <button className={tab === 'new' ? 'filter active' : 'filter'} onClick={() => setTab('new')}>
          New ({recommended.length})
        </button>
        <button className={tab === 'learning' ? 'filter active' : 'filter'} onClick={() => setTab('learning')}>
          Learning ({learningSongs.length})
        </button>
        <button className={tab === 'known' ? 'filter active' : 'filter'} onClick={() => setTab('known')}>
          Learned ({knownSongs.length})
        </button>
      </div>

      {tab === 'new' && (
        knownChords.length === 0 ? (
          <p className="muted">Pick the chords you know in My Chords to get recommendations.</p>
        ) : recommended.length === 0 ? (
          <p className="muted">No new songs yet – learn the chord above to unlock more!</p>
        ) : (
          <>
            <p className="muted">New songs you can play now (easiest first).</p>
            <ul className="song-list">
              {recommended.map((song) => (
                <SongRow key={songKey(song)} song={song} knownChords={knownChords} marks={marks} setMarks={setMarks} onOpenSong={onOpenSong} />
              ))}
            </ul>
          </>
        )
      )}

      {tab === 'learning' && (
        learningSongs.length === 0 ? (
          <p className="muted">Nothing here yet. Swipe a song left to start learning it.</p>
        ) : (
          <ul className="song-list">
            {learningSongs.map((song) => (
              <SongRow key={songKey(song)} song={song} knownChords={knownChords} marks={marks} setMarks={setMarks} onOpenSong={onOpenSong} />
            ))}
          </ul>
        )
      )}

      {tab === 'known' && (
        knownSongs.length === 0 ? (
          <p className="muted">No songs marked yet. Swipe a song right when you can play it.</p>
        ) : (
          <>
            <p className="muted">Songs you already know – play them again to keep in shape.</p>
            <ul className="song-list">
              {knownSongs.map((song) => (
                <SongRow key={songKey(song)} song={song} knownChords={knownChords} marks={marks} setMarks={setMarks} onOpenSong={onOpenSong} />
              ))}
            </ul>
          </>
        )
      )}
    </div>
  )
}
