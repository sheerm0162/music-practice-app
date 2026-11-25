import { stageOf } from '../logic/songbook.js'
import TodayCard from '../components/TodayCard.jsx'
import WeekSongs from '../components/WeekSongs.jsx'
import { useState } from 'react'
import { playableSongs, nextChordsToLearn, unlockText, songKey } from '../logic/songs.js'
import { ChordPick } from '../components/Art.jsx'
import Icon from '../components/Icon.jsx'
import QuizPair from '../components/QuizPair.jsx'
import SongRow, { SWIPE_HELP } from '../components/SongRow.jsx'
import { playableWithCapo } from '../logic/capo.js'
import { useCapoSetting } from '../settings.js'

const LEVEL = { easy: 1, medium: 2, hard: 3 }

// Practice screen: recommendations + best next chord + "Play by chord".
export default function Practice({ library, knownChords, learningChords, marks, setMarks, onOpenSong, goTo, goBack, plan, onToggleStep, onPickWeekSongs }) {
  // NEW songs I can play: playable, and not marked "I know this song". Easiest first.
  // Also songs I can play with a capo (v0.4) – after the no-capo ones of the same level.
  const { useCapo } = useCapoSetting()
  const capoSongs = new Set(useCapo ? playableWithCapo(library, knownChords) : [])
  const isWish = (s) => stageOf(marks[songKey(s)]) === 'wish' // my wishlist comes first (#95)
  const recommended = [...playableSongs(library, knownChords), ...capoSongs]
    .filter((s) => !['known', 'learning'].includes(stageOf(marks[songKey(s)])))
    .sort((a, b) => isWish(b) - isWish(a) || (LEVEL[a.difficulty] || 9) - (LEVEL[b.difficulty] || 9) || capoSongs.has(a) - capoSongs.has(b))

  // Songs I marked "I know this song".
  const knownSongs = library.filter((s) => (marks[songKey(s)] || {}).known)

  const learningSongs = library.filter((s) => stageOf(marks[songKey(s)]) === 'learning')

  const [tab, setTab] = useState('new') // 'new' or 'known'
  const best = nextChordsToLearn(library, knownChords, marks, learningChords)[0]

  return (
    <div className="page">

      <TodayCard plan={plan} library={library} onToggle={onToggleStep} onOpenSong={onOpenSong} onOpenChord={(c) => goTo('byChord', c)} onOpenQuiz={(mode) => goTo('quiz', mode)} onOpenChanges={(pair) => goTo('rhythm', { tab: 'changes', pair })} />

      {plan?.weekChord && <WeekSongs plan={plan} library={library} knownChords={knownChords} marks={marks} onPick={onPickWeekSongs} onOpenSong={onOpenSong} />}

      <h3 className="quiz-more">More quizzes – 10 questions</h3>
      <QuizPair goTo={goTo} from="practice" />

      {best && (
        <button className="color-card orange card-btn small-card" onClick={() => goTo('byChord', best.chord)}>
          <div className="row pick-row">
            <span className="card-col pick-text">
              <b>{knownChords.length === 0 && learningChords.length === 0 ? 'Your first chord' : 'Next chord to learn'}</b>
              <span>{unlockText(best)}</span>
            </span>
            <ChordPick chord={best.chord} size={42} /><span className="sr-only">{best.chord}</span>
            <span className="grow" />
            <Icon name="right" size={20} />
          </div>
        </button>
      )}

      <div className="quiz-pair rhythm-pair">
        <button className="color-card pink card-btn" onClick={() => goTo('rhythm', 'metronome')}><b>Metronome</b><span>Play on the beat</span></button>
        <button className="color-card orange card-btn" onClick={() => goTo('rhythm', 'changes')}><b>Chord changes</b><span>Switch on the beat</span></button>
      </div>

      <button className="color-card violet card-btn small-card" onClick={() => goTo('byChord')}>
        <div className="row">
          <span className="round-icon"><Icon name="guitar" size={24} /></span>
          <span className="card-col grow">
            <b>Play by chord</b>
            <span>Pick a chord you know or a new one</span>
          </span>
          <Icon name="right" size={20} />
        </div>
      </button>

      <h3>My songbook</h3>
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
            <p className="muted">New songs you can play now – your wishlist first, then the easiest.</p>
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
          <p className="muted">Nothing here yet. To start learning a song: {SWIPE_HELP}.</p>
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
