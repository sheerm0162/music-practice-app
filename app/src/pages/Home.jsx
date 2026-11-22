import { playableSongs, missingChords, nextChordsToLearn, songKey } from '../logic/songs.js'
import { playableWithCapo, bestCapo } from '../logic/capo.js'
import { dateStr } from '../logic/progress.js'
import { useCapoSetting } from '../settings.js'
import Mascot from '../components/Mascot.jsx'

// Home = my dashboard (#41), new look (#42). Every block leads to an action: practice, learn a chord, play a song.
export default function Home({ library, knownChords, marks, practiceDays, setPracticeDays, streakWeeks, weekGoal, goTo, onOpenSong }) {
  const { useCapo } = useCapoSetting()
  const canPlayNow = playableSongs(library, knownChords)
  const withCapo = useCapo ? playableWithCapo(library, knownChords).length : 0 // playable only with a capo (v0.4)
  const canPlay = canPlayNow.length + withCapo
  const songsIKnow = Object.values(marks).filter((m) => m.known).length

  // 1. This week: Sun..Sat dots + "I practiced today"
  const now = new Date()
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now)
    d.setDate(now.getDate() - now.getDay() + i) // Sunday = 0 (week starts Sunday, #11)
    return dateStr(d)
  })
  const today = dateStr()
  const doneDays = week.filter((d) => practiceDays.includes(d)).length
  const practicedToday = practiceDays.includes(today)
  function togglePracticed() {
    setPracticeDays(practicedToday ? practiceDays.filter((d) => d !== today) : [...practiceDays, today])
  }

  // 3. The one chord that unlocks the most songs
  const next = nextChordsToLearn(library, knownChords)[0]

  // 4. Songs only ONE chord away (as written; skip songs already playable with capo if the switch is on)
  const almost = library
    .filter((s) => {
      const miss = missingChords(s, knownChords)
      if (!miss || miss.length !== 1) return false
      if (useCapo && bestCapo(s, knownChords)?.missing.length === 0) return false
      return true
    })
    .slice(0, 3)

  // 5. Wishlist
  const wish = library.filter((s) => marks[songKey(s)]?.wish)
  const canPlayKeys = new Set(canPlayNow.map(songKey))
  const wishCanPlay = wish.filter(
    (s) => canPlayKeys.has(songKey(s)) || (useCapo && bestCapo(s, knownChords)?.missing.length === 0)
  ).length

  const dateText = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <div className="page">
      <header className="home-head">
        <span className="muted">{dateText}</span>
        <h1>Let's play</h1>
      </header>

      {/* Streak hero */}
      <button className="hero-card" onClick={() => goTo('progress')}>
        <Mascot mood={streakWeeks > 0 ? 'fire' : 'happy'} color="orange" size={84} />
        <span className="hero-text">
          <b>{streakWeeks > 0 ? `${streakWeeks}-week streak!` : 'Start your streak'}</b>
          <span>{streakWeeks > 0 ? "You're on fire – keep going" : `Practice ${weekGoal} days this week`}</span>
          <span className="hero-link">See my progress ›</span>
        </span>
      </button>

      {/* 1. This week */}
      <section className="color-card pink">
        <div className="row">
          <b>This week</b>
          <span>{doneDays} / {weekGoal} days</span>
        </div>
        <div className="week-dots">
          {week.map((d, i) => (
            <span key={d} className={'dot' + (practiceDays.includes(d) ? ' on' : '') + (d === today ? ' today' : '')} title={d}>
              {'SMTWTFS'[i]}
            </span>
          ))}
        </div>
        <button className={practicedToday ? 'white-btn done' : 'white-btn'} onClick={togglePracticed}>
          {practicedToday ? '✓ Practiced today' : 'I practiced today'}
        </button>
      </section>

      {/* 2. Big numbers */}
      <section className="dash-stats">
        <button className="stat" onClick={() => goTo('practice')}>
          <span className="stat-num">{canPlay}</span>
          <span className="stat-label">songs I can play</span>
        </button>
        <button className="stat" onClick={() => goTo('chords')}>
          <span className="stat-num">{knownChords.length}</span>
          <span className="stat-label">chords I know</span>
        </button>
        <button className="stat" onClick={() => goTo('playlist')}>
          <span className="stat-num">{songsIKnow}</span>
          <span className="stat-label">songs I know</span>
        </button>
      </section>

      {/* 3. Next chord */}
      {next && (
        <section className="color-card orange">
          <div className="row">
            <span className="card-col">
              <span className="card-kicker">Next chord to learn</span>
              <span className="big-chord">{next.chord}</span>
              <span>Unlocks {next.songs.length} new {next.songs.length === 1 ? 'song' : 'songs'}</span>
            </span>
            <Mascot mood="wow" color="purple" size={64} />
          </div>
          <button className="white-btn" onClick={() => goTo('byChord', next.chord)}>See how to play {next.chord}</button>
        </section>
      )}

      {/* 4. Almost there */}
      {almost.length > 0 && (
        <section className="color-card teal">
          <b>Almost there – 1 chord away</b>
          {almost.map((s) => (
            <button key={songKey(s)} className="glass-row" onClick={() => onOpenSong(s)}>
              <span className="glass-title">{s.title}</span>
              <span className="glass-chip">+ {missingChords(s, knownChords)[0]}</span>
            </button>
          ))}
        </section>
      )}

      {/* 5. Wishlist */}
      <section className="color-card blue">
        <div className="row">
          <span className="card-col">
            <b>Wishlist</b>
            {wish.length === 0 ? (
              <span>No songs yet – tap ⭐ on a song to add it.</span>
            ) : (
              <span>{wishCanPlay} of {wish.length} you can play now</span>
            )}
          </span>
          <Mascot mood="cool" color="pink" size={56} />
        </div>
        {wish.length > 0 && <button className="white-btn" onClick={() => goTo('playlist')}>Open my playlist</button>}
      </section>
    </div>
  )
}
