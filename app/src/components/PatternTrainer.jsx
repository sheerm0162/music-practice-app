import { useEffect, useRef, useState } from 'react'
import { PICKING, STRUMMING, FINGER, startPattern, stepStrings, bassStrings } from '../logic/picking.js'
import { chordShapes } from '../logic/diagrams.js'
import { stopSound } from '../logic/sound.js'
import { usePersistentState } from '../storage.js'
import { DiagramPic } from './ChordDiagram.jsx'

const STARTER = ['G', 'C', 'D', 'Em', 'Am']
const STRING_NAMES = { 1: 'e', 2: 'B', 3: 'G', 4: 'D', 5: 'A', 6: 'E' }

// Picking / strumming trainer (#127): pick a chord and a pattern, press Start – the app plays it with a click,
// and the step you're on lights up. "4 clean rounds" → a little faster.
export default function PatternTrainer({ kind, knownChords, learningChords }) {
  const patterns = kind === 'strum' ? STRUMMING : PICKING
  const mine = [...new Set([...knownChords, ...learningChords])].filter((c) => chordShapes(c).length)
  const chords = mine.length >= 2 ? mine : STARTER
  const [chord, setChord] = usePersistentState(kind + 'Chord', chords[0])
  const [pid, setPid] = usePersistentState(kind + 'Pattern', patterns[0].id)
  const [bpm, setBpmState] = usePersistentState(kind + 'Bpm', 60)
  const [click, setClick] = usePersistentState('patternClick', true)
  const [step, setStep] = useState(-1) // -1 = stopped
  const run = useRef(null)

  const pattern = patterns.find((p) => p.id === pid) || patterns[0]
  const now = chords.includes(chord) ? chord : chords[0]
  const shape = chordShapes(now)[0]
  const bass = shape ? bassStrings(shape) : {}
  const rounds = step < 0 ? 0 : Math.floor(step / pattern.steps.length)

  const stop = () => { run.current?.stop(); run.current = null; setStep(-1) }
  useEffect(() => stop, [])
  const start = () => {
    stop()
    stopSound()
    run.current = startPattern({ kind, pattern, shape, bpm, click, onStep: setStep })
  }
  // A new chord / pattern / click setting while playing → start again with it
  useEffect(() => { if (run.current) start() }, [now, pid, click]) // eslint-disable-line react-hooks/exhaustive-deps
  const setBpm = (b) => {
    const v = Math.min(160, Math.max(40, b))
    setBpmState(v)
    run.current?.setBpm(v)
  }

  const at = step < 0 ? -1 : step % pattern.steps.length
  const counts = pattern.steps.map((_, i) => (i % pattern.sub === 0 ? String(i / pattern.sub + 1) : '&'))

  return (
    <>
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
                <span className={'strum-arrow ' + (s || 'rest')}>{s === 'D' ? '↓' : s === 'U' ? '↑' : '·'}</span>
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
        {kind !== 'strum' && <p className="muted small">p = thumb · i = index · m = middle · a = ring</p>}
        {step >= 0 && (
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
        <button className={run.current ? 'primary metro-go on' : 'primary metro-go'} onClick={run.current ? stop : start}>{run.current ? 'Stop' : 'Play with me'}</button>
        <p className="muted small">Listen once, then play along. Start slow – clean beats fast.</p>
      </section>
    </>
  )
}
