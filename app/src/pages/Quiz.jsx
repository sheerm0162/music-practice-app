import { useEffect, useState } from 'react'
import Hero from '../components/Hero.jsx'
import Icon from '../components/Icon.jsx'
import ChordQuiz from '../components/ChordQuiz.jsx'
import { Neck } from '../components/Art.jsx'
import { canHear, quizChords } from '../logic/quiz.js'
import { stopSound } from '../logic/sound.js'
import { usePersistentState } from '../storage.js'

// Chord quiz (#96). daily = from Today's practice: 1 right answer gives the mark, then guessing by ear.
// Not daily = for fun (from My Chords): see or hear, as long as you like.
export default function Quiz({ daily, dailyDone, onDailyDone, knownChords, goBack, goTo }) {
  const [mode, setMode] = useState('see')
  const [run, setRun] = useState(0) // right answers in a row
  const [score, setScore] = useState({ right: 0, all: 0 })
  const [best, setBest] = usePersistentState('quizBest', {}) // { see: 5, hear: 2 } – most in a row
  const ear = canHear(knownChords)
  useEffect(() => () => stopSound(), [])

  function answer(right) {
    const now = right ? run + 1 : 0
    setRun(now)
    setScore((s) => ({ right: s.right + right, all: s.all + 1 }))
    if (now > (best[mode] || 0)) setBest({ ...best, [mode]: now })
    if (right && daily && !dailyDone) onDailyDone()
  }
  function change(m) {
    stopSound()
    setMode(m)
    setRun(0)
    setScore({ right: 0, all: 0 })
  }

  if (quizChords(knownChords).length === 0) {
    return (
      <div className="page">
        <button className="back" onClick={goBack}>← Back</button>
        <Hero tone="chords" kicker="Chord quiz" title="No chords yet" sub="Mark the chords you know, then come back" art={<Neck />} />
        <button className="primary" onClick={() => goTo('chords')}>My Chords</button>
      </div>
    )
  }

  const title = daily ? (dailyDone ? 'Done for today!' : 'Name 1 chord') : score.all ? `${score.right} of ${score.all} right` : 'Just for fun'
  const sub = daily && !dailyDone ? '1 right answer = 1 mark in Today’s practice' : `${run} in a row · best ${best[mode] || 0}`
  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <Hero tone="chords" kicker={daily ? 'Daily quiz' : 'Chord quiz'} title={title} sub={sub} art={<Neck />} />

      {daily && dailyDone && mode === 'see' && (
        <section className="panel quiz-done">
          <span className="quiz-mark"><Icon name="check" size={20} /></span>
          <span className="grow"><b>Today's mark is yours.</b><br /><span className="muted small">{ear ? 'Want to try by ear? Only chords you know.' : 'Keep playing, or go back.'}</span></span>
          {ear && <button className="primary" onClick={() => change('hear')}>By ear</button>}
        </section>
      )}

      {(!daily || dailyDone) && (
        <div className="filters" role="group" aria-label="Quiz type">
          <button className={mode === 'see' ? 'filter active' : 'filter'} aria-pressed={mode === 'see'} onClick={() => change('see')}>See the chord</button>
          <button className={mode === 'hear' ? 'filter active' : 'filter'} aria-pressed={mode === 'hear'} onClick={() => change('hear')}>Guess by ear</button>
        </div>
      )}

      <ChordQuiz key={mode} knownChords={knownChords} mode={mode} onAnswer={answer} />
    </div>
  )
}
