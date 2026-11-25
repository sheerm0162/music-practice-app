import { stageOf } from '../logic/songbook.js'
import { confetti } from '../celebrate.js'
import { playableSongs, missingChords, nextChordsToLearn, songKey, isStarted } from '../logic/songs.js'
import { playableWithCapo, bestCapo } from '../logic/capo.js'
import { dateStr } from '../logic/progress.js'
import { useCapoSetting } from '../settings.js'
import { TOUCH } from '../components/SongRow.jsx'
import PlaylistImport from '../components/PlaylistImport.jsx'
import { BigFlame, SmallGuitar, ChordPick, WishLines } from '../components/Art.jsx'
import Icon from '../components/Icon.jsx'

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
  const next = nextChordsToLearn(library, knownChords, marks)[0]

  // 4. Songs only ONE chord away (as written; skip songs already playable with capo if the switch is on)
  //    New songs only, my wishlist first (#95)
  const stage = (s) => stageOf(marks[songKey(s)])
  const almost = library
    .filter((s) => {
      if (isStarted(marks, s)) return false
      const miss = missingChords(s, knownChords)
      if (!miss || miss.length !== 1) return false
      if (useCapo && bestCapo(s, knownChords)?.missing.length === 0) return false
      return true
    })
    .sort((a, b) => (stage(b) === 'wish') - (stage(a) === 'wish'))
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
        <h1>Let's play<SmallGuitar /></h1>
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

      {/* 1. This week – a tap anywhere opens the calendar, except on the "I practiced" button */}
      <section className="color-card pink clickable" onClick={() => goTo('progress')}>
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
        <button className={practicedToday ? 'white-btn done' : 'white-btn'} onClick={(e) => { e.stopPropagation(); togglePracticed(e) }}>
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
            <span className="card-col grow">
              <span className="pick-line">
                <span className="card-kicker">Next chord to learn</span>
                <ChordPick chord={next.chord} size={46} /><span className="sr-only">{next.chord}</span>
              </span>
              <b className="pick-big">Unlocks {next.songs.length} new {next.songs.length === 1 ? 'song' : 'songs'}</b>
              {next.wish > 0 && <span className="streak-sub">{next.wish} from your wishlist</span>}
            </span>
            <Icon name="right" size={20} />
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

      {/* 5. Wishlist – dark and calm; the first 3 songs, then the whole list */}
      <section className="color-card wish-card">
        <WishLines />
        <button className="wish-top" onClick={() => goTo('playlist', 'wish')}>
          <span className="card-col grow">
            <span className="card-kicker">Wishlist</span>
            <b>{wish.length === 0 ? 'Songs to learn next' : `${wish.length} ${wish.length === 1 ? 'song' : 'songs'} to learn`}</b>
            <span className="streak-sub">{wish.length === 0 ? TOUCH ? 'Swipe a song left to add it.' : 'Tap the star on a song you want to learn.' : `You can play ${wishCanPlay} of them now`}</span>
          </span>
        </button>
        {wish.slice(0, 3).map((s) => (
          <button key={songKey(s)} className="glass-row" onClick={() => onOpenSong(s)}>
            <span className="glass-title" dir="auto">{s.title}</span>
            <Icon name="right" size={16} />
          </button>
        ))}
        {wish.length > 3 && <button className="wish-more" onClick={() => goTo('playlist', 'wish')}>See all {wish.length}</button>}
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
