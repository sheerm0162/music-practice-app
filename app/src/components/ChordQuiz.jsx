import { useEffect, useState } from 'react'
import { makeQuestion, quizShape } from '../logic/quiz.js'
import { playShape } from '../logic/sound.js'
import { DiagramPic } from './ChordDiagram.jsx'
import Icon from './Icon.jsx'

// For fun: one question after another (#96). onAnswer(right, { chord, pick }) – only the first guess counts.
export default function ChordQuiz({ knownChords, mode, onAnswer, onNext, last, onFinish }) {
  const [q, setQ] = useState(() => makeQuestion(knownChords, mode))
  const [picked, setPicked] = useState(null)
  if (!q) {
    return <p className="muted">{mode === 'hear' ? 'Mark at least 2 chords as known to play by ear.' : 'Mark a chord you know first.'}</p>
  }
  function pick(option) {
    setPicked(option)
    playShape(quizShape(q)) // hear the right answer
    onAnswer(option === q.chord, { chord: q.chord, pick: option })
  }
  function next() {
    setQ(makeQuestion(knownChords, mode, q.chord))
    setPicked(null)
    onNext?.()
  }
  return (
    <Question q={q} mode={mode} picks={picked ? [picked] : []} over={!!picked} onPick={pick}>
      <button className="primary" onClick={last ? onFinish : next}>{last ? 'See my score' : 'Next question'}</button>
    </Question>
  )
}

// One question on the screen. picks = my guesses, over = the answer is shown. Also used by the daily quiz.
export function Question({ q, mode, picks, over, onPick, children }) {
  const shape = quizShape(q)
  const right = picks.includes(q.chord)
  // (#232) each tap: the button presses in + rings, so you SEE it played; after 2 taps a volume hint
  const [taps, setTaps] = useState(0)
  const [ringing, setRinging] = useState(false)
  const [pressed, setPressed] = useState(false)
  useEffect(() => {
    if (!ringing) return
    const t = setTimeout(() => setRinging(false), 1300)
    return () => clearTimeout(t)
  }, [ringing, taps])
  function play(gap) {
    playShape(shape, gap)
    setTaps((n) => n + 1)
    setRinging(false)
    requestAnimationFrame(() => setRinging(true)) // restart the rings on every tap
  }
  return (
    <section className="panel quiz">
      <b>{mode === 'see' ? 'Which chord is this?' : 'Which chord do you hear?'}</b>
      <div className="quiz-ask">
        {mode === 'see' || over ? (
          <DiagramPic shape={shape} label={over ? q.chord : 'Chord diagram'} />
        ) : (
          // (#236) iPhone Safari ignores :active on buttons → "pressed" is set by our own touch events
          <button className={'quiz-sound' + (ringing ? ' playing' : '') + (pressed ? ' pressed' : '')} aria-label="Play the chord"
            onPointerDown={() => setPressed(true)} onPointerUp={() => setPressed(false)} onPointerLeave={() => setPressed(false)} onPointerCancel={() => setPressed(false)}
            onClick={() => play()}><span className="qs-face"><Icon name="sound" size={44} /></span></button>
        )}
      </div>
      {mode === 'hear' && !over && (
        <div className="row sound-row">
          {/* (#236) words you can't miss while it plays – also with Reduce Motion on (no rings then) */}
          {ringing ? <span className="sound-now">♪ Playing…</span> : <span className="muted small">Tap to hear it, as many times as you want</span>}
          <button className="link-btn" onClick={() => play(0.5)}>One by one</button>
        </div>
      )}
      {mode === 'hear' && !over && taps >= 1 && <p className="muted sound-hint">Hear nothing? Turn up the volume with the side buttons.</p>}
      <div className="quiz-options">
        {q.options.map((o) => {
          const isRight = over && o === q.chord
          const isWrong = picks.includes(o) && o !== q.chord
          return (
            <button key={o} disabled={over || picks.includes(o)} onClick={() => onPick(o)}
              className={'quiz-option' + (isRight ? ' right' : isWrong ? ' wrong' : '')}>
              {o} {isRight && <Icon name="check" size={18} />}{isWrong && <Icon name="close" size={18} />}
            </button>
          )
        })}
      </div>
      <p className="quiz-result" role="status">{over && (right ? 'Right!' : `It's ${q.chord}`)}</p>
      {over && (
        <div className="row quiz-next">
          <button className="link-btn" onClick={() => playShape(shape)}><Icon name="sound" size={16} /> Listen</button>
          {children}
        </div>
      )}
    </section>
  )
}
