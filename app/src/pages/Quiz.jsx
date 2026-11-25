import { useEffect, useState } from 'react'
import Hero from '../components/Hero.jsx'
import Icon from '../components/Icon.jsx'
import ChordQuiz, { Question } from '../components/ChordQuiz.jsx'
import { Neck } from '../components/Art.jsx'
import { quizChords, quizState, quizShape } from '../logic/quiz.js'
import { confetti } from '../celebrate.js'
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

// For fun: rounds of 10 questions, then a score (#107).
const ROUND = 10
function praise(right) {
  if (right === ROUND) return 'Rockstar!'
  if (right >= 8) return 'So close!'
  if (right >= 5) return 'Nice round!'
  return 'Good practice!'
}

function FunQuiz({ firstMode, knownChords, goBack }) {
  const [mode, setMode] = useState(firstMode)
  const [round, setRound] = useState(0) // a new number = a new round
  const [answers, setAnswers] = useState([]) // [true, false…] of this round
  const [question, setQuestion] = useState(1)
  const [over, setOver] = useState(false) // the score screen
  const [best, setBest] = usePersistentState('quizBest', {}) // { see: 5 (old: in a row), seeRound: 9, hearRound: 6 }
  const right = answers.filter(Boolean).length
  const record = best[mode + 'Round']

  function finish() {
    stopSound()
    if (right > (record || 0)) setBest({ ...best, [mode + 'Round']: right })
    if (right === ROUND) confetti(180)
    setOver(true)
    window.scrollTo(0, 0)
  }
  function start(m = mode) {
    stopSound()
    setMode(m)
    setAnswers([])
    setQuestion(1)
    setOver(false)
    setRound(round + 1)
    window.scrollTo(0, 0)
  }
  const name = mode === 'see' ? 'See quiz' : 'Listen quiz'
  if (over) {
    return (
      <div className="page">
        <Hero tone={right === ROUND ? 'orange' : 'chords'} kicker={name} title={praise(right)} sub={record && record > right ? `Your best: ${record}/${ROUND}` : 'Your best round so far'} percent={right * ROUND} art={<ScoreArt right={right} />} />
        <div className="quiz-dots" role="img" aria-label={`${right} of ${ROUND} right`}>
          {answers.map((ok, i) => <span key={i} className={ok ? 'ok' : 'no'}><Icon name={ok ? 'check' : 'close'} size={14} /></span>)}
        </div>
        <button className="primary" onClick={() => start()}>Another round</button>
        <button className="link-btn" onClick={goBack}>Back</button>
      </div>
    )
  }
  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <Hero tone="chords" kicker={name} title={`Question ${question} of ${ROUND}`} sub={`${right} right`} percent={answers.length * ROUND} art={<Neck />} />
      <div className="filters" role="group" aria-label="Quiz type">
        <button className={mode === 'see' ? 'filter active' : 'filter'} aria-pressed={mode === 'see'} onClick={() => start('see')}>See quiz</button>
        <button className={mode === 'hear' ? 'filter active' : 'filter'} aria-pressed={mode === 'hear'} onClick={() => start('hear')}>Listen quiz</button>
      </div>
      <ChordQuiz key={mode + round} knownChords={knownChords} mode={mode} onAnswer={(ok) => setAnswers([...answers, ok])} onNext={() => setQuestion(question + 1)} last={answers.length >= ROUND} onFinish={finish} />
    </div>
  )
}

// The score in a gold record
function ScoreArt({ right }) {
  return (
    <svg className="art" viewBox="0 0 100 100" width="92" height="92" role="img" aria-label={`Score ${right} of ${ROUND}`}>
      <circle cx="50" cy="50" r="47" fill="#17122b" />
      <circle cx="50" cy="50" r="40" fill="none" stroke="#e9cf95" strokeWidth="1.5" opacity="0.5" />
      <text x="50" y="59" textAnchor="middle" fontSize="28" fontWeight="900" fill="#ffd75e">{right}/{ROUND}</text>
    </svg>
  )
}
