import { confetti } from '../celebrate.js'
import { playableSongs, missingChords, nextChordsToLearn, songKey } from '../logic/songs.js'
import { playableWithCapo, bestCapo } from '../logic/capo.js'
import { dateStr } from '../logic/progress.js'
import { useCapoSetting } from '../settings.js'
import PlaylistImport from '../components/PlaylistImport.jsx'
import Mascot from '../components/Mascot.jsx'

// Home = my dashboard (#41), new look (#42). Every block leads to an action: practice, learn a chord, play a song.
export default function Home({ library, knownChords, marks, practiceDays, setPracticeDays, streakWeeks, weekGoal, goTo, onOpenSong, onImport }) {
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
    <svg className="fire-guitar" viewBox="-14 0 128 128" width="116" height="116" aria-hidden="true">
      {/* the fire (flickers) */}
      <g className={number > 0 ? 'big-flame lit' : 'big-flame'}>
        <path className="fl fl-1" d={d} fill="#ff5a1f" transform="translate(-8 0) scale(1.16 1.08)" />
        <path className="fl fl-2" d={d} fill="#ff9a2e" transform="translate(8 28) scale(0.84)" />
        <path className="fl fl-3" d={d} fill="#ffd75e" transform="translate(19 50) scale(0.62)" />
      </g>
      {/* the guitar, in front of the fire */}
      <g transform="rotate(24 50 84)" strokeLinejoin="round">
        <rect x="43" y="4" width="14" height="19" rx="4" fill="#3a1660" />
        {[8, 13, 18].map((y) => <g key={y} fill="#ffe9c7"><circle cx="41" cy={y} r="2" /><circle cx="59" cy={y} r="2" /></g>)}
        <rect x="45.500" y="20" width="9" height="46" fill="#5b2a16" />
        {[27, 34, 41, 48].map((y) => <path key={y} d={`M45.500 ${y}h9`} stroke="#ffe9c7" strokeWidth="1" />)}
        <path d="M50 55 C62 53 71 59 69 69 C68 75 70 78 74 83 C83 96 75 119 50 119 C25 119 17 96 26 83 C30 78 32 75 31 69 C29 59 38 53 50 55 Z" fill="#c9702b" stroke="#5b2a16" strokeWidth="2.500" />
        <path d="M45.500 54h9v14h-9z" fill="#5b2a16" />
        <circle cx="50" cy="80" r="13" fill="#3a1660" stroke="#ffe9c7" strokeWidth="1.500" />
        <rect x="38" y="103" width="24" height="5" rx="2" fill="#5b2a16" />
        {[48, 50, 52].map((x) => <path key={x} d={`M${x} 20V104`} stroke="#ffe9c7" strokeWidth="0.600" opacity="0.8" />)}
        {number > 0 && <circle cx="50" cy="80" r="12" fill="#3a1660" />}
      </g>
      {/* the streak number, straight, inside the sound hole (which is at 50,80 turned by 24° around 50,84) */}
      {number > 0 && <text x="51.600" y="86.500" textAnchor="middle" fontSize={number > 99 ? 12 : 17} fontWeight="900" fill="#ffd75e">{number}</text>}
    </svg>
  )
}
