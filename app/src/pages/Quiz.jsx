import { useEffect, useState } from 'react'
import Hero from '../components/Hero.jsx'
import Icon from '../components/Icon.jsx'
import ChordQuiz, { Question } from '../components/ChordQuiz.jsx'
import { Neck } from '../components/Art.jsx'
import { quizChords, quizState, quizShape } from '../logic/quiz.js'
import { playShape, stopSound } from '../logic/sound.js'
import { usePersistentState } from '../storage.js'

// Chord quiz. daily = 'see' / 'hear' from Today's practice (#101), else for fun, from My Chords (#96).
export default function Quiz({ daily, funMode, plan, onPick, knownChords, goBack, goTo }) {
  useEffect(() => () => stopSound(), [])
  if (daily && plan?.quiz?.[daily]) return <DailyQuiz mode={daily} plan={plan} onPick={onPick} goBack={goBack} goTo={goTo} />
  if (quizChords(knownChords).length === 0) {
    return (
      <div className="page">
        <button className="back" onClick={goBack}>← Back</button>
        <Hero tone="chords" kicker="Chord quiz" title="No chords yet" sub="Mark the chords you know, then come back" art={<Neck />} />
        <button className="primary" onClick={() => goTo('chords')}>My Chords</button>
      </div>
    )
  }
  return <FunQuiz firstMode={funMode} knownChords={knownChords} goBack={goBack} />
}

// One question. Missed it → a second chance with another chord. The same questions all day; my guesses are in today's plan.
function DailyQuiz({ mode, plan, onPick, goBack, goTo }) {
  const { q, count, last, solved } = quizState(plan, mode)
  const [again, setAgain] = useState(false) // on the second-chance question
  const over = count > 0 && !again // show the answer of my last guess
  const question = q(over ? count - 1 : count)
  const other = mode === 'see' ? 'hear' : 'see'
  const otherLeft = plan.quiz[other] && !plan.done.includes('quiz-' + other)

  function pick(option) {
    playShape(quizShape(question)) // hear the right answer
    setAgain(false)
    onPick(mode, option)
  }
  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <Hero tone="chords" kicker={mode === 'see' ? 'See quiz' : 'Listen quiz'} title={solved ? 'Done for today!' : count === 0 ? 'Daily quiz' : again ? 'Second chance' : 'Almost!'}
        sub={solved ? 'A new question tomorrow' : over ? 'Try again with another chord' : 'Guess right = 1 mark for today'} art={<Neck />} />

      <Question key={over ? count - 1 : count} q={question} mode={mode} picks={over ? [last] : []} over={over} onPick={pick}>
        {!solved && <button className="primary" onClick={() => setAgain(true)}>Second chance</button>}
        {solved && otherLeft && <button className="primary" onClick={() => goTo('quiz', other)}>{other === 'hear' ? 'Listen quiz' : 'See quiz'}</button>}
      </Question>

      {solved && !otherLeft && (
        <button className="color-card violet card-btn small-card" onClick={() => goTo('quiz', 'fun-' + mode)}>
          <div className="row">
            <span className="card-col grow">
              <b>Want more?</b>
              <span>Practice more chord quizzes</span>
            </span>
            <span className="round-icon"><Icon name="right" size={24} /></span>
          </div>
        </button>
      )}
    </div>
  )
}

// See or hear, as long as you like
function FunQuiz({ firstMode, knownChords, goBack }) {
  const [mode, setMode] = useState(firstMode)
  const [run, setRun] = useState(0) // right answers in a row
  const [score, setScore] = useState({ right: 0, all: 0 })
  const [best, setBest] = usePersistentState('quizBest', {}) // { see: 5, hear: 2 } – most in a row

  function answer(right) {
    const now = right ? run + 1 : 0
    setRun(now)
    setScore((s) => ({ right: s.right + right, all: s.all + 1 }))
    if (now > (best[mode] || 0)) setBest({ ...best, [mode]: now })
  }
  function change(m) {
    stopSound()
    setMode(m)
    setRun(0)
    setScore({ right: 0, all: 0 })
  }
  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <Hero tone="chords" kicker={mode === 'see' ? 'See quiz' : 'Listen quiz'} title={score.all ? `${score.right} of ${score.all} right` : 'Just for fun'} sub={`${run} in a row · best ${best[mode] || 0}`} art={<Neck />} />
      <div className="filters" role="group" aria-label="Quiz type">
        <button className={mode === 'see' ? 'filter active' : 'filter'} aria-pressed={mode === 'see'} onClick={() => change('see')}>See quiz</button>
        <button className={mode === 'hear' ? 'filter active' : 'filter'} aria-pressed={mode === 'hear'} onClick={() => change('hear')}>Listen quiz</button>
      </div>
      <ChordQuiz key={mode} knownChords={knownChords} mode={mode} onAnswer={answer} />
    </div>
  )
}
