import { useState } from 'react'
import ChordDiagram from '../components/ChordDiagram.jsx'
import { useCapoSetting } from '../settings.js'

// My Chords screen: tap a chord to mark that you know it (tap again to unmark),
// or switch to "See how to play" and tap a chord to see its diagram.

// Beginner chords shown first, in this order.
const BASIC = ['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'F']

// A grid of chord buttons (outside MyChords so it isn't re-created on every render).
function ChordGrid({ chords, knownChords, shown, onTap }) {
  return (
    <div className="chord-grid">
      {chords.map((c) => (
        <button
          key={c}
          className={(knownChords.includes(c) ? 'chord known' : 'chord') + (shown === c ? ' shown' : '')}
          onClick={() => onTap(c)}
        >
          {c}
        </button>
      ))}
    </div>
  )
}

export default function MyChords({ library, knownChords, setKnownChords, goBack }) {
  const [mode, setMode] = useState('mark') // 'mark' = tap marks I know · 'see' = tap shows the diagram
  const [shown, setShown] = useState(null) // chord whose diagram is open
  const { useCapo, setUseCapo } = useCapoSetting()

  // Every chord that appears in our songs, and how many songs use it.
  const uses = new Map()
  for (const song of library) for (const c of song.chords || []) uses.set(c, (uses.get(c) || 0) + 1)
  const allChords = [...uses.keys()]
  const basic = BASIC.filter((c) => allChords.includes(c))
  // Most-used chords first – the most useful ones to learn.
  const more = allChords.filter((c) => !BASIC.includes(c)).sort((a, b) => uses.get(b) - uses.get(a))

  function onTap(chord) {
    if (mode === 'see') return setShown(shown === chord ? null : chord)
    if (knownChords.includes(chord)) {
      setKnownChords(knownChords.filter((c) => c !== chord))
    } else {
      setKnownChords([...knownChords, chord])
    }
  }

  const grid = { knownChords, shown: mode === 'see' ? shown : null, onTap }

  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <h2>✋ My Chords</h2>
      <p className="muted">You know {knownChords.length} chords.</p>

      {/* Tools: with a capo, more songs become playable with the chords I know (#36, off by default) */}
      <label className="switch-row">
        <input type="checkbox" checked={useCapo} onChange={(e) => setUseCapo(e.target.checked)} />
        <span>I play with a capo <span className="muted small">– shows songs you can play with easier chords + a capo</span></span>
      </label>

      <div className="filters">
        <span className="muted">Tap to:</span>
        <button className={mode === 'mark' ? 'filter active' : 'filter'} onClick={() => setMode('mark')}>✅ Mark I know</button>
        <button className={mode === 'see' ? 'filter active' : 'filter'} onClick={() => setMode('see')}>👀 See how to play</button>
      </div>

      {/* Stays at the top while scrolling, so you see the diagram of the chord you tapped */}
      {mode === 'see' && shown && (
        <div className="diagram-sticky">
          <ChordDiagram key={shown} chord={shown} />
          <button className="link-btn" onClick={() => setShown(null)}>Close</button>
        </div>
      )}

      <h3>Basic chords</h3>
      <ChordGrid chords={basic} {...grid} />

      <h3>More chords · most used in your songs first</h3>
      <ChordGrid chords={more} {...grid} />
    </div>
  )
}
