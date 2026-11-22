import { playableSongs, missingChords, nextChordsToLearn, songKey } from '../logic/songs.js'
import { playableWithCapo, bestCapo } from '../logic/capo.js'
import { dateStr } from '../logic/progress.js'
import { useCapoSetting } from '../settings.js'

// Home = my dashboard (#41). Every block leads to an action: practice, learn a chord, play a song.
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

  // 4. Songs only ONE chord away (as written; with capo if the capo switch is on)
  const almost = library
    .filter((s) => {
      const miss = missingChords(s, knownChords)
      if (!miss || miss.length !== 1) return false
      if (useCapo && bestCapo(s, knownChords)?.missing.length === 0) return false // already playable with capo
      return true
    })
    .slice(0, 3)

  // 5. Wishlist
  const wish = library.filter((s) => marks[songKey(s)]?.wish)
  const canPlayKeys = new Set(canPlayNow.map(songKey))
  const wishCanPlay = wish.filter(
    (s) => canPlayKeys.has(songKey(s)) || (useCapo && bestCapo(s, knownChords)?.missing.length === 0)
  ).length

  return (
    <div className="page">
      <header className="home-header">
        <h1>🎸 My Practice</h1>
        <span className="streak">🔥 {streakWeeks} {streakWeeks === 1 ? 'week' : 'weeks'}</span>
      </header>

      {/* 1. This week */}
      <section className="dash-card">
        <div className="row">
          <b>This week</b>
          <button className="link-btn" onClick={() => goTo('progress')}>{doneDays} / {weekGoal} days ›</button>
        </div>
        <div className="week-dots">
          {week.map((d, i) => (
            <span key={d} className={'dot' + (practiceDays.includes(d) ? ' on' : '') + (d === today ? ' today' : '')} title={d}>
              {'SMTWTFS'[i]}
            </span>
          ))}
        </div>
        <button className={practicedToday ? 'big-btn done' : 'big-btn'} onClick={togglePracticed}>
          {practicedToday ? '✅ Practiced today' : 'I practiced today'}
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
          <span className="stat-label">songs I know 🎸</span>
        </button>
      </section>

      {/* 3. Next chord */}
      {next && (
        <section className="dash-card">
          <b>🔓 Next chord to learn: {next.chord}</b>
          <span className="muted">Unlocks {next.songs.length} new {next.songs.length === 1 ? 'song' : 'songs'}</span>
          <button className="big-btn" onClick={() => goTo('byChord', next.chord)}>See how to play {next.chord}</button>
        </section>
      )}

      {/* 4. Almost there */}
      {almost.length > 0 && (
        <section className="dash-card">
          <b>🎯 Almost there – 1 chord away</b>
          {almost.map((s) => (
            <button key={songKey(s)} className="dash-song" onClick={() => onOpenSong(s)}>
              <span className="dash-song-title">{s.title}</span>
              <span className="muted small">missing <span className="chip missing">{missingChords(s, knownChords)[0]}</span></span>
            </button>
          ))}
        </section>
      )}

      {/* 5. Wishlist */}
      <section className="dash-card">
        <b>⭐ Wishlist</b>
        {wish.length === 0 ? (
          <span className="muted">No songs yet – tap ⭐ on a song to add it.</span>
        ) : (
          <button className="link-btn left" onClick={() => goTo('playlist')}>
            {wishCanPlay} of {wish.length} you can play now ›
          </button>
        )}
      </section>
    </div>
  )
}
