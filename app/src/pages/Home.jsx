import { confetti } from '../celebrate.js'
import { playableSongs, nextChordsToLearn, unlockText, songKey } from '../logic/songs.js'
import { bestCapo } from '../logic/capo.js'
import { planSteps } from '../logic/today.js'
import { dateStr } from '../logic/progress.js'
import { useCapoSetting } from '../settings.js'
import { TOUCH } from '../components/SongRow.jsx'
import PlaylistImport from '../components/PlaylistImport.jsx'
import { BigFlame, SmallGuitar, ChordPick, WishLines } from '../components/Art.jsx'
import Icon from '../components/Icon.jsx'
import TodayCard from '../components/TodayCard.jsx'
import { useState } from 'react'
import { askUser } from '../components/AppDialog.jsx'

// Home = my dashboard (#41), new look (#42). Short since #124: streak, this week, today's practice, ONE next step, wishlist.
// The numbers live on Playlist, the "1 chord away" songs on the Map, the steps on Practice.
export default function Home({ firstName = '', plan, onToggleStep, library, knownChords, learningChords, marks, practiceDays, setPracticeDays, streakWeeks, weekGoal, goTo, onOpenSong, onImport, onUpdate }) {
  const { useCapo } = useCapoSetting()
  const [todayOpen, setTodayOpen] = useState(false)
  const canPlayNow = playableSongs(library, knownChords)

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
  async function togglePracticed() {
    // (#256) a second tap by mistake removed today (and its points) at once – now the app's own pop-up asks first
    if (practicedToday && !(await askUser({ title: 'Remove today?', text: "Today won't count as a practice day.", icon: 'calendar', ok: 'Remove', cancel: 'Keep it' }))) return
    if (!practicedToday) confetti(doneDays + 1 === weekGoal ? 220 : 110) // the weekly goal gets more
    setPracticeDays(practicedToday ? practiceDays.filter((d) => d !== today) : [...practiceDays, today])
  }

  const steps = plan ? planSteps(plan, library) : []
  const todaySteps = steps.length
  // (#256) what today really has – a beginner's first days have 1–3 steps, not always "2 quizzes, a chord practice and your song"
  const todayParts = (() => {
    const has = (...kinds) => steps.some((x) => kinds.includes(x.kind))
    const quizzes = steps.filter((x) => x.kind === 'quiz' || x.kind === 'challenge').length
    const parts = [
      quizzes > 1 ? `${quizzes} quizzes` : quizzes === 1 ? 'A quiz' : null,
      has('chord') ? 'a new chord' : has('changes', 'rhythm') ? 'a chord practice' : null,
      has('song', 'pick') ? 'your song' : null,
    ].filter(Boolean)
    const text = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts.at(-1) : parts[0] || ''
    return text.charAt(0).toUpperCase() + text.slice(1)
  })()
  const todayDone = plan ? planSteps(plan, library).filter((x) => plan.done.includes(x.id)).length : 0

  // 3. The one chord that unlocks the most songs
  const next = nextChordsToLearn(library, knownChords, marks, learningChords)[0]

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
        {/* #188: the user's first name (from My Profile); no name yet → "Let's play" */}
        <h1 dir="auto">{firstName.trim() ? `Hi ${firstName.trim()}!` : "Let's play"}<SmallGuitar /></h1>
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

      {/* 2. Today's practice: a short line; a tap opens the full card right here (#125) */}
      {todaySteps > 0 && (todayOpen ? (
        <div className="today-home">
          <TodayCard plan={plan} library={library} onToggle={onToggleStep} onOpenSong={onOpenSong} onOpenChord={(c) => goTo('byChord', c)}
            onOpenQuiz={(mode) => goTo('quiz', mode)} onOpenChanges={(pair) => goTo('rhythm', { tab: 'changes', pair })} onOpenRhythm={(tab, pid) => goTo('rhythm', { tab, pid })} onPickSongs={() => goTo('weekSongs')} onCollapse={() => setTodayOpen(false)} />
        </div>
      ) : (
        <button className="color-card today-mini card-btn" aria-expanded="false" onClick={() => setTodayOpen(true)}>
          <span className="card-col grow">
            <span className="card-kicker">Today's practice</span>
            <b>{todayDone === todaySteps ? 'All done!' : todayDone === 0 ? `${todaySteps} short ${todaySteps === 1 ? 'step' : 'steps'}` : `${todaySteps - todayDone} ${todaySteps - todayDone === 1 ? 'step' : 'steps'} left`}</b>
            <span className="streak-sub">{todayDone === todaySteps ? 'See you tomorrow' : todayDone === 0 ? todayParts : 'Keep going'}</span>
          </span>
          <span className="today-mini-num">{todayDone}/{todaySteps}</span>
          <Icon name="right" size={20} className="turned" />
        </button>
      ))}

      {/* 3. Next chord – centered, like before (Sheer, #125) */}
      {next && (
        <button className="color-card orange card-btn small-card" onClick={() => goTo('byChord', next.chord)}>
          <div className="row pick-row">
            <span className="card-col pick-text">
              <b>{knownChords.length === 0 && learningChords.length === 0 ? 'Your first chord' : 'Next chord to learn'}</b>
              <span>{unlockText(next)}</span>
            </span>
            <ChordPick chord={next.chord} size={42} /><span className="sr-only">{next.chord}</span>
            <span className="grow" />
            <Icon name="right" size={20} />
          </div>
        </button>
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
          <PlaylistImport onOpen={onImport} onUpdate={onUpdate} />
        </>
      )}
    </div>
  )
}
