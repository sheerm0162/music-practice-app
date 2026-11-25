import { useEffect, useState } from 'react'
import Hero from '../components/Hero.jsx'
import Icon from '../components/Icon.jsx'
import ChordQuiz, { Question } from '../components/ChordQuiz.jsx'
import { Neck } from '../components/Art.jsx'
import { quizChords, quizShape } from '../logic/quiz.js'
import { playShape, stopSound } from '../logic/sound.js'
import { usePersistentState } from '../storage.js'

// Chord quiz. daily = from Today's practice (#99), not daily = for fun, from My Chords (#96).
export default function Quiz({ daily, plan, onPick, knownChords, goBack, goTo }) {
  useEffect(() => () => stopSound(), [])
  if (daily && plan?.quiz?.see) return <DailyQuiz plan={plan} onPick={onPick} goBack={goBack} goTo={goTo} />
  if (quizChords(knownChords).length === 0) {
    return (
      <div className="page">
        <button className="back" onClick={goBack}>← Back</button>
        <Hero tone="chords" kicker="Chord quiz" title="No chords yet" sub="Mark the chords you know, then come back" art={<Neck />} />
        <button className="primary" onClick={() => goTo('chords')}>My Chords</button>
      </div>
    )
  }
  return <FunQuiz knownChords={knownChords} goBack={goBack} />
}

// 1 question by look, then 1 by ear. The same questions all day; my guesses are saved in today's plan.
function DailyQuiz({ plan, onPick, goBack, goTo }) {
  const { quiz, picks = {} } = plan
  const solved = (m) => !!picks[m]?.includes(quiz[m].chord)
  const modes = quiz.hear ? ['see', 'hear'] : ['see']
  const left = modes.filter((m) => !solved(m)).length
  const [step, setStep] = useState(solved('see') && quiz.hear ? 'hear' : 'see')

  function pick(option) {
    if (option === quiz[step].chord) playShape(quizShape(quiz[step]))
    onPick(step, option)
  }
  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <Hero tone="chords" kicker="Daily quiz" title={left === 0 ? 'Done for today!' : step === 'see' ? 'By look' : 'By ear'}
        sub={left === 0 ? 'New questions tomorrow' : modes.length > 1 ? `Question ${step === 'see' ? 1 : 2} of 2` : '1 question a day'} art={<Neck />} />

      <Question key={step} q={quiz[step]} mode={step} picks={picks[step] || []} over={solved(step)} onPick={pick}>
        {step === 'see' && quiz.hear && <button className="primary" onClick={() => setStep('hear')}>Now by ear</button>}
        {step === 'hear' && <button className="link-btn" onClick={() => setStep('see')}>By look</button>}
      </Question>

      {left === 0 && (
        <button className="color-card violet card-btn small-card" onClick={() => goTo('quiz')}>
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
function FunQuiz({ knownChords, goBack }) {
  const [mode, setMode] = useState('see')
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
      <Hero tone="chords" kicker="Chord quiz" title={score.all ? `${score.right} of ${score.all} right` : 'Just for fun'} sub={`${run} in a row · best ${best[mode] || 0}`} art={<Neck />} />
      <div className="filters" role="group" aria-label="Quiz type">
        <button className={mode === 'see' ? 'filter active' : 'filter'} aria-pressed={mode === 'see'} onClick={() => change('see')}>See the chord</button>
        <button className={mode === 'hear' ? 'filter active' : 'filter'} aria-pressed={mode === 'hear'} onClick={() => change('hear')}>Guess by ear</button>
      </div>
      <ChordQuiz key={mode} knownChords={knownChords} mode={mode} onAnswer={answer} />
    </div>
  )
}
