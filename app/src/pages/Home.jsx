import TodayCard from '../components/TodayCard.jsx'
import { confetti } from '../celebrate.js'
import { playableSongs, missingChords, nextChordsToLearn, songKey } from '../logic/songs.js'
import { playableWithCapo, bestCapo } from '../logic/capo.js'
import { dateStr } from '../logic/progress.js'
import { useCapoSetting } from '../settings.js'
import PlaylistImport from '../components/PlaylistImport.jsx'
import Mascot from '../components/Mascot.jsx'

// Home = my dashboard (#41), new look (#42). Every block leads to an action: practice, learn a chord, play a song.
export default function Home({ library, knownChords, marks, practiceDays, setPracticeDays, streakWeeks, weekGoal, goTo, onOpenSong, onImport, plan, onToggleStep }) {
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
    if (!practicedToday) confetti(doneDays + 1 === weekGoal ? 220 : 110) // the weekly goal gets more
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

      {/* Streak: a big flame with the number of weeks, and the way to this week's goal */}
      <button className="streak-card" onClick={() => goTo('progress')}>
        <span className="streak-text">
          <span className="card-kicker">{streakWeeks > 0 ? 'On fire' : 'Light it up'}</span>
          <b>{streakWeeks > 0 ? `${streakWeeks}-week streak` : 'Start your streak'}</b>
          <span className="streak-bar"><span style={{ width: Math.min(100, (doneDays / weekGoal) * 100) + '%' }} /></span>
          <span className="streak-sub">
            {doneDays >= weekGoal ? 'Goal reached this week!' : `${weekGoal - doneDays} more ${weekGoal - doneDays === 1 ? 'day' : 'days'} this week`}
          </span>
        </span>
        <BigFlame number={streakWeeks} />
      </button>

      <TodayCard plan={plan} library={library} onToggle={onToggleStep} onOpenSong={onOpenSong} onOpenChord={(c) => goTo('byChord', c)} />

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
          {practicedToday ? 'Practiced today' : 'I practiced today'}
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
        <button className="stat" onClick={() => goTo('playlist', 'known')}>
          <span className="stat-num">{songsIKnow}</span>
          <span className="stat-label">songs learned</span>
        </button>
      </section>

      {/* 3. Next chord */}
      {next && (
        <button className="color-card orange card-btn small-card" onClick={() => goTo('byChord', next.chord)}>
          <div className="row">
            <span className="card-col">
              <span className="card-kicker">Next chord to learn</span>
              <span>
                <span className="next-chord">{next.chord}</span> unlocks {next.songs.length} new {next.songs.length === 1 ? 'song' : 'songs'}
              </span>
            </span>
            <span className="next-go" aria-hidden="true">›</span>
          </div>
        </button>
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
              <span>No songs yet – tap the star on a song to add it.</span>
            ) : (
              <span>{wishCanPlay} of {wish.length} you can play now</span>
            )}
          </span>
          <Mascot mood="cool" color="pink" size={56} />
        </div>
        {wish.length > 0 && <button className="white-btn" onClick={() => goTo('playlist', 'wish')}>Open my wishlist</button>}
      </section>

      {/* 6. Playlist */}
      {onImport && (
        <>
          <h3>My songs</h3>
          <PlaylistImport onImport={onImport} />
        </>
      )}
    </div>
  )
}

// Our own flame (#73): three layers that flicker. The number inside = weeks in a row.
function BigFlame({ number }) {
  const d = 'M50 2 C53 24 84 38 84 74 C84 98 69 114 50 114 C31 114 16 98 16 74 C16 58 24 48 30 38 C32 48 36 52 41 54 C38 34 42 16 50 2 Z'
  return (
    <svg className={number > 0 ? 'big-flame lit' : 'big-flame'} viewBox="0 0 100 118" width="96" height="113" aria-hidden="true">
      <path className="fl fl-1" d={d} fill="#ff5a1f" />
      <path className="fl fl-2" d={d} fill="#ff9a2e" transform="translate(13 31) scale(0.74)" />
      <path className="fl fl-3" d={d} fill="#ffd75e" transform="translate(25 58) scale(0.5)" />
      {number > 0 && <text x="50" y="98" textAnchor="middle" fontSize="30" fontWeight="900" fill="#5a1a00">{number}</text>}
    </svg>
  )
}
