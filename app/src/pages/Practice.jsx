import { stageOf } from '../logic/songbook.js'
import TodayCard from '../components/TodayCard.jsx'
import { useState } from 'react'
import { playableSongs, nextChordsToLearn, songKey } from '../logic/songs.js'
import { ChordPick } from '../components/Art.jsx'
import Icon from '../components/Icon.jsx'
import SongRow, { SWIPE_HELP } from '../components/SongRow.jsx'
import { playableWithCapo } from '../logic/capo.js'
import { planSteps } from '../logic/today.js'
import { useCapoSetting } from '../settings.js'

const LEVEL = { easy: 1, medium: 2, hard: 3 }

// Practice screen: recommendations + best next chord + "Play by chord".
export default function Practice({ library, knownChords, learningChords, marks, setMarks, onOpenSong, goTo, goBack, plan, onToggleStep }) {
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

      <TodayCard plan={plan} library={library} onToggle={onToggleStep} onOpenSong={onOpenSong} onOpenChord={(c) => goTo('byChord', c)} onOpenQuiz={(mode) => goTo('quiz', mode)} onOpenChanges={(pair) => goTo('rhythm', { tab: 'changes', pair })} onOpenRhythm={(tab, pid) => goTo('rhythm', { tab, pid })} onPickSongs={() => goTo('weekSongs')} />

      {/* (#258) No song in today's practice and nothing playable yet (a beginner's first days) → one quiet line to the
          easy songs on My Playlist ("The stage is ready"). Gone as soon as there is a song to play. */}
      {plan && playableSongs(library, knownChords).length === 0 && !planSteps(plan, library).some((x) => x.kind === 'song' || x.kind === 'pick') && (
        <button className="link-btn" onClick={() => goTo('playlist')}>＋ Want a song to play now? Add an easy one</button>
      )}

      {/* Practice more (#119): three groups, the same tiles */}
      <h3 className="practice-head">Learn</h3>
      <div className="tile-grid">
        {best && (
          <Tile tone="orange" art={<ChordPick chord={best.chord} size={40} />} title={`${knownChords.length === 0 && learningChords.length === 0 ? 'First chord' : 'Next chord'}: ${best.chord}`}
            sub={best.songs.length ? `Unlocks ${best.songs.length} ${best.songs.length === 1 ? 'song' : 'songs'}` : `In ${best.uses} of your songs`} onClick={() => goTo('byChord', best.chord)} />
        )}
        <Tile tone="violet" icon="guitar" title="Play by chord" sub="Any chord + its songs" onClick={() => goTo('byChord')} />
      </div>

      <h3 className="practice-head">Quizzes <span>10 questions</span></h3>
      <div className="tile-grid">
        <Tile tone="blue" icon="eye" title="See quiz" sub="Name the chord you see" onClick={() => goTo('quiz', 'fun-see', 'practice')} />
        <Tile tone="teal" icon="sound" title="Listen quiz" sub="Name the chord you hear" onClick={() => goTo('quiz', 'fun-hear', 'practice')} />
      </div>

      <h3 className="practice-head">Rhythm</h3>
      <div className="tile-grid">
        <Tile tone="pink" icon="note" title="Metronome" sub="Play on the beat" onClick={() => goTo('rhythm', 'metronome')} />
        <Tile tone="night" icon="refresh" title="Chord changes" sub="Switch on the beat" onClick={() => goTo('rhythm', 'changes')} />
        <Tile tone="mint" icon="guitar" title="Picking" sub="Fingerpicking patterns" onClick={() => goTo('rhythm', 'picking')} />
        <Tile tone="gold" icon="bolt" title="Strumming" sub="Down-up patterns" onClick={() => goTo('rhythm', 'strumming')} />
      </div>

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

// One practice tile: icon (or a drawing), title, one short line
function Tile({ tone, icon, art, title, sub, onClick }) {
  return (
    <button className={'tile-card ' + tone} onClick={onClick}>
      <span className="tile-icon">{art || <Icon name={icon} size={22} />}</span>
      <b>{title}</b>
      <span>{sub}</span>
    </button>
  )
}
