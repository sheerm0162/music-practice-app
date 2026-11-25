import { useState } from 'react'
import { makeQuestion } from '../logic/quiz.js'
import { playShape } from '../logic/sound.js'
import { DiagramPic } from './ChordDiagram.jsx'
import Icon from './Icon.jsx'

// One question after another (#96). onAnswer(right) is called once per question – only the first guess counts.
export default function ChordQuiz({ knownChords, mode, onAnswer }) {
  const [q, setQ] = useState(() => makeQuestion(knownChords, mode))
  const [picked, setPicked] = useState(null)
  if (!q) {
    return <p className="muted">{mode === 'hear' ? 'Mark at least 2 chords as known to play by ear.' : 'Mark a chord you know first.'}</p>
  }
  const right = picked === q.chord

  function pick(option) {
    if (picked) return
    setPicked(option)
    playShape(q.shape) // hear the right answer
    onAnswer(option === q.chord)
  }
  function next() {
    setQ(makeQuestion(knownChords, mode, q.chord))
    setPicked(null)
  }

  return (
    <section className="panel quiz">
      <b>{mode === 'see' ? 'Which chord is this?' : 'Which chord do you hear?'}</b>
      <div className="quiz-ask">
        {mode === 'see' || picked ? (
          <DiagramPic shape={q.shape} label={picked ? q.chord : 'Chord diagram'} />
        ) : (
          <button className="quiz-sound" aria-label="Play the chord" onClick={() => playShape(q.shape)}><Icon name="sound" size={44} /></button>
        )}
      </div>
      {mode === 'hear' && !picked && (
        <div className="row sound-row">
          <span className="muted small">Tap to hear it, as many times as you want</span>
          <button className="link-btn" onClick={() => playShape(q.shape, 0.5)}>One by one</button>
        </div>
      )}
      <div className="quiz-options">
        {q.options.map((o) => (
          <button key={o} disabled={!!picked} onClick={() => pick(o)}
            className={'quiz-option' + (picked && o === q.chord ? ' right' : picked === o ? ' wrong' : '')}>
            {o} {picked && o === q.chord && <Icon name="check" size={18} />}{picked === o && !right && <Icon name="close" size={18} />}
          </button>
        ))}
      </div>
      <p className="quiz-result" role="status">{picked && (right ? 'Right!' : `It's ${q.chord}`)}</p>
      {picked && (
        <div className="row quiz-next">
          <button className="link-btn" onClick={() => playShape(q.shape)}><Icon name="sound" size={16} /> Listen</button>
          <button className="primary" onClick={next}>Next question</button>
        </div>
      )}
    </section>
  )
}
