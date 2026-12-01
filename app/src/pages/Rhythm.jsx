import { useState } from 'react'
import Hero from '../components/Hero.jsx'
import Metronome, { useMetronome, MetronomeControls, BeatDots } from '../components/Metronome.jsx'
import { DiagramPic } from '../components/ChordDiagram.jsx'
import { chordShapes } from '../logic/diagrams.js'
import { usePersistentState } from '../storage.js'
import { MetronomeArt } from '../components/Art.jsx'
import { CHANGE_GOAL } from '../logic/today.js'
import { confetti } from '../celebrate.js'
import PatternTrainer from '../components/PatternTrainer.jsx'

// Rhythm (#114): a metronome + chord changes (switch between 2 chords on the beat) + picking and strumming (#127).
const TABS = [
  { id: 'metronome', title: 'Metronome', sub: 'Play on the beat' },
  { id: 'changes', title: 'Chord changes', sub: 'Switch between 2 chords on the beat' },
  { id: 'picking', title: 'Picking', sub: 'Fingerpicking patterns, one string at a time' },
  { id: 'strumming', title: 'Strumming', sub: 'Down and up strum patterns' },
]
export default function Rhythm({ start, challenge, patternChallenge = null, knownChords, learningChords, goBack, goTo }) {
  const [tab, setTab] = useState(TABS.some((t) => t.id === start) ? start : 'metronome')
  const t = TABS.find((x) => x.id === tab)
  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <Hero tone="pink" kicker="Rhythm" title={t.title} sub={t.sub} art={<MetronomeArt />} />
      <div className="filters wrap" role="group" aria-label="Rhythm">
        {TABS.map((x) => (
          <button key={x.id} className={tab === x.id ? 'filter active' : 'filter'} aria-pressed={tab === x.id} onClick={() => setTab(x.id)}>{x.title}</button>
        ))}
      </div>
      {tab === 'metronome' && <section className="panel"><Metronome /></section>}
      {tab === 'changes' && <Changes challenge={challenge} knownChords={knownChords} learningChords={learningChords} goTo={goTo} />}
      {/* key = a new trainer when switching, so the sound stops */}
      {tab === 'picking' && <PatternTrainer key="pick" kind="pick" knownChords={knownChords} learningChords={learningChords} challenge={patternChallenge?.kind === 'pick' ? patternChallenge : null} />}
      {tab === 'strumming' && <PatternTrainer key="strum" kind="strum" knownChords={knownChords} learningChords={learningChords} challenge={patternChallenge?.kind === 'strum' ? patternChallenge : null} />}
    </div>
  )
}

const EVERY = [4, 2, 1]
function Changes({ challenge, knownChords, learningChords, goTo }) {
  const mine = [...new Set([...learningChords, ...knownChords])].filter((c) => chordShapes(c).length)
  const [savedPair, setPair] = usePersistentState('changePair', [])
  const [picked, setPicked] = useState(false) // a chord I tapped replaces today's challenge pair
  const saved = challenge && !picked ? challenge.pair : savedPair
  const pair = saved.filter((c) => mine.includes(c) || challenge?.pair.includes(c))
  for (const c of mine) if (pair.length < 2 && !pair.includes(c)) pair.push(c)
  const [every, setEvery] = usePersistentState('changeEvery', 4)
  const [changes, setChanges] = useState(0)
  const goal = challenge && !picked ? CHANGE_GOAL : null
  const m = useMetronome((n) => {
    if (n > 0 && n % every === 0) setChanges((c) => {
      if (goal && c + 1 === goal && !challenge.done) { challenge.onDone(); confetti(120) } // today's challenge is done
      return c + 1
    })
  })
  const total = Math.max(0, m.beat)
  const now = pair[Math.floor(total / every) % 2]
  const next = pair[(Math.floor(total / every) + 1) % 2]
  const left = every - (total % every) // beats until the change

  if (pair.length < 2) {
    return (
      <section className="panel">
        <p>Chord changes need 2 chords. Mark the chords you know or are learning.</p>
        <button className="primary" onClick={() => goTo('chords')}>My Chords</button>
      </section>
    )
  }
  function choose(c) {
    if (pair.includes(c)) return
    m.stop()
    setChanges(0)
    setPicked(true)
    setPair([pair[1], c]) // the new chord replaces the older one
  }
  return (
    <>
      {goal && <p className="challenge-note">Today's challenge: {goal} clean changes between {pair[0]} and {pair[1]}</p>}
      <section className="panel change-stage" aria-live="off">
        <BeatDots beat={m.beat} beats={every === 1 ? 4 : every} />
        <div className="change-now">
          <b>{now}</b>
          <DiagramPic shape={chordShapes(now)[0]} label={`How to play ${now}`} />
        </div>
        <p className="muted">{m.on ? `${left === every ? 'Change now!' : `Next: ${next} in ${left}`}` : `Then ${next}`}</p>
        {goal ? (
          <p className="change-count"><b>{Math.min(changes, goal)}</b> / {goal} changes{(changes >= goal || challenge.done) && ' · Challenge done!'}</p>
        ) : m.on && <p className="change-count"><b>{changes}</b> changes</p>}
      </section>
      <section className="panel">
        <h3>Chords</h3>
        <div className="chip-row">
          {mine.map((c) => <button key={c} className={pair.includes(c) ? 'chip big shown' : 'chip big'} aria-pressed={pair.includes(c)} onClick={() => choose(c)}>{c}</button>)}
        </div>
        <h3>Change every</h3>
        <div className="filters" role="group" aria-label="Change every">
          {EVERY.map((n) => <button key={n} className={every === n ? 'filter active' : 'filter'} aria-pressed={every === n} onClick={() => { setEvery(n); setChanges(0) }}>{n} {n === 1 ? 'beat' : 'beats'}</button>)}
        </div>
        <MetronomeControls m={m} showBeats={false} />
        <p className="muted small">Start slow. When it feels easy, change more often or go faster.</p>
      </section>
    </>
  )
}
