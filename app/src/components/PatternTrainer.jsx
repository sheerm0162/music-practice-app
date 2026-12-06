import { useEffect, useRef, useState } from 'react'
import { PICKING, STRUMMING, FINGER, startPattern, stepStrings, bassStrings } from '../logic/picking.js'
import { chordShapes } from '../logic/diagrams.js'
import { stopSound } from '../logic/sound.js'
import { usePersistentState } from '../storage.js'
import { DiagramPic } from './ChordDiagram.jsx'
import { confetti } from '../celebrate.js'

const STARTER = ['G', 'C', 'D', 'Em', 'Am']
const STRING_NAMES = { 1: 'e', 2: 'B', 3: 'G', 4: 'D', 5: 'A', 6: 'E' }

// Picking / strumming trainer (#127): pick a chord and a pattern, press Start – the app plays it with a click,
// and the step you're on lights up. "4 clean rounds" → a little faster.
// challenge (#203) = today's pattern: { kind, pid, goal, done, onDone } – it opens on that pattern, and goal rounds = done
export default function PatternTrainer({ kind, knownChords, learningChords, challenge = null }) {
  const patterns = kind === 'strum' ? STRUMMING : PICKING
  const mine = [...new Set([...knownChords, ...learningChords])].filter((c) => chordShapes(c).length)
  const base = mine.length >= 2 ? mine : STARTER
  // (#278) today's challenge chord (e.g. "on G") is always in the list, even if it isn't one of my chords yet
  const cc = challenge?.chord && chordShapes(challenge.chord).length ? challenge.chord : null
  const chords = cc && !base.includes(cc) ? [...base, cc] : base
  const [chord, setChord] = usePersistentState(kind + 'Chord', chords[0])
  const [pid, setPid] = usePersistentState(kind + 'Pattern', patterns[0].id)
  const [bpm, setBpmState] = usePersistentState(kind + 'Bpm', 60)
  const [click, setClick] = usePersistentState('patternClick', true)
  const [step, setStep] = useState(-1) // -1 = stopped
  const run = useRef(null)

  // (#278) opened from today's challenge → its pattern AND its chord (before: only the pattern, the chord stayed the last one used)
  useEffect(() => { if (challenge) { setPid(challenge.pid); if (cc) setChord(cc) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const pattern = patterns.find((p) => p.id === pid) || patterns[0]
  const now = chords.includes(chord) ? chord : chords[0]
  const shape = chordShapes(now)[0]
  const bass = shape ? bassStrings(shape) : {}
  const rounds = step < 0 ? 0 : Math.floor(step / pattern.steps.length)

  const stop = () => { run.current?.stop(); run.current = null; setStep(-1) }
  useEffect(() => stop, [])
  const [listening, setListening] = useState(false)
  // (#237) Leaving the page closes the sound engine (#236) → the pattern stops. Show "Start" again instead of a silent run.
  useEffect(() => {
    const hide = () => { if (document.hidden && run.current) { stop(); setListening(false) } }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const today = challenge && pattern.id === challenge.pid && !listening
  useEffect(() => { if (today && rounds >= challenge.goal && !challenge.done) { challenge.onDone(); confetti(120) } }, [rounds]) // eslint-disable-line react-hooks/exhaustive-deps
  const start = (demo = false) => {
    stop()
    stopSound()
    setListening(demo)
    const end = pattern.steps.length * 2 // "Listen" = the pattern twice, then stop
    run.current = startPattern({ kind, pattern, shape, bpm, click: demo ? false : click, onStep: (i) => {
      setStep(i)
      if (demo && i >= end - 1) setTimeout(() => { stop(); setListening(false) }, (60 / bpm / pattern.sub) * 1000 + 600)
    } })
  }
  // A new chord / pattern / click setting while playing → start again with it
  useEffect(() => { if (run.current && !listening) start() }, [now, pid, click]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (listening) { stop(); setListening(false) } }, [now, pid]) // eslint-disable-line react-hooks/exhaustive-deps
  const setBpm = (b) => {
    const v = Math.min(160, Math.max(40, b))
    setBpmState(v)
    run.current?.setBpm(v)
  }

  const at = step < 0 ? -1 : step % pattern.steps.length
  const counts = pattern.steps.map((_, i) => (i % pattern.sub === 0 ? String(i / pattern.sub + 1) : '&'))

  return (
    <>
      {/* (#203) today's practice step */}
      {challenge && (
        <p className="challenge-note">
          Today's challenge: {challenge.goal} rounds of {patterns.find((p) => p.id === challenge.pid)?.name}{challenge.chord ? ` on ${challenge.chord}` : ''}
          {challenge.done ? ' · Done!' : today && rounds > 0 ? ` · ${Math.min(rounds, challenge.goal)} / ${challenge.goal}` : ' · press Start'}
        </p>
      )}
      <section className="panel">
        <h3>Pattern</h3>
        <div className="pattern-list">
          {patterns.map((p) => (
            <button key={p.id} className={p.id === pattern.id ? 'pattern-item on' : 'pattern-item'} aria-pressed={p.id === pattern.id} onClick={() => setPid(p.id)}>
              <b>{p.name}</b>
              <span className={'level-tag ' + p.level.toLowerCase()}>{p.level}</span>
            </button>
          ))}
        </div>
        <p className="muted pattern-tip">{pattern.tip}</p>
        {pattern.say && <p className="pattern-say" aria-label={`Say it: ${pattern.say}`}>“{pattern.say}”</p>}
        <button className="listen-btn" onClick={() => (listening ? (stop(), setListening(false)) : start(true))}>
          {listening ? '■ Stop' : '▶ Listen to how it sounds'}
        </button>
      </section>

      <section className="panel pattern-stage" aria-live="off">
        <div className="pattern-chord">
          <b>{now}</b>
          {shape && <DiagramPic shape={shape} label={`How to play ${now}`} />}
        </div>
        {kind === 'strum' ? (
          <div className="strum-row" style={{ gridTemplateColumns: `repeat(${pattern.steps.length}, 1fr)` }}>
            {pattern.steps.map((s, i) => (
              <div key={i} className={'strum-cell' + (i === at ? ' lit' : '')}>
                {/* No strum = a faint arrow: the hand still moves (down on the beat, up on the "and") */}
                <span className={'strum-arrow ' + (s || 'rest')}>{(s || (i % pattern.sub === 0 ? 'D' : 'U')) === 'D' ? '↓' : '↑'}</span>
                <span className="pattern-count">{counts[i]}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="tab-view" role="img" aria-label={`${pattern.name} on ${now}`}>
            {[1, 2, 3, 4, 5, 6].map((no) => (
              <div key={no} className="tab-line">
                <span className="tab-name">{STRING_NAMES[no]}</span>
                {pattern.steps.map((s, i) => {
                  const hit = shape && stepStrings(s, shape).includes(no)
                  const role = s.find((r) => (typeof r === 'number' ? r : bass[r]) === no)
                  return (
                    <span key={i} className={'tab-cell' + (i === at ? ' lit' : '')}>
                      {hit && <span className={'tab-dot' + (no >= 4 ? ' bass' : '')}>{FINGER[role] || 'p'}</span>}
                    </span>
                  )
                })}
              </div>
            ))}
            <div className="tab-line counts">
              <span className="tab-name" />
              {counts.map((c, i) => <span key={i} className={'tab-cell pattern-count' + (i === at ? ' lit' : '')}>{c}</span>)}
            </div>
          </div>
        )}
        {kind !== 'strum' ? <p className="muted small">p = thumb · i = index · m = middle · a = ring</p>
          : pattern.steps.includes(null) && <p className="muted small">Faint arrow = move your hand, but miss the strings.</p>}
        {step >= 0 && !listening && (
          <p className="change-count"><b>{rounds}</b> {rounds === 1 ? 'round' : 'rounds'}
            {rounds >= 4 && <button className="link-btn" onClick={() => setBpm(bpm + 5)}> · Easy? Go faster (+5)</button>}
          </p>
        )}
      </section>

      <section className="panel">
        <h3>Chord</h3>
        <div className="chip-row">
          {chords.map((c) => <button key={c} className={c === now ? 'chip big shown' : 'chip big'} aria-pressed={c === now} onClick={() => setChord(c)}>{c}</button>)}
        </div>
        <div className="metro-speed">
          <button className="metro-step" aria-label="Slower" onClick={() => setBpm(bpm - 5)}>−</button>
          <span className="metro-bpm"><b>{bpm}</b><span>beats a minute</span></span>
          <button className="metro-step" aria-label="Faster" onClick={() => setBpm(bpm + 5)}>+</button>
        </div>
        <label className="pattern-click"><input type="checkbox" checked={click} onChange={(e) => setClick(e.target.checked)} /> Metronome click</label>
        <button className={run.current && !listening ? 'primary metro-go on' : 'primary metro-go'} onClick={run.current && !listening ? stop : () => start()}>{run.current && !listening ? 'Stop' : 'Play with me'}</button>
        <p className="muted small">Listen first, then play along – it loops until you stop. Start slow: clean beats fast.</p>
      </section>
    </>
  )
}
