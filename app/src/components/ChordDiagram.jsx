import ChordTheory from './ChordTheory.jsx'
import Icon from './Icon.jsx'
import { useEffect, useState } from 'react'
import { chordShapes, shapeTitle } from '../logic/diagrams.js'
import { playShape, stopSound } from '../logic/sound.js'

// Picture of the guitar neck for one chord (decision #26: we draw it ourselves, as SVG).
// Strings go left (low E) → right (high e). Frets go top → bottom.
const STRINGS = 6
const FRETS = 5 // how many frets the picture shows
const W = 150, H = 190 // picture size
const LEFT = 25, TOP = 40, GAP_X = 20, GAP_Y = 28 // space between strings / frets

export default function ChordDiagram({ chord }) {
  const shapes = chordShapes(chord)
  const [i, setI] = useState(0) // which shape (easiest = first)
  useEffect(() => () => stopSound(), []) // leaving the chord stops the sound

  if (!shapes.length) {
    return (
      <div className="diagram-box">
        <b>{chord}</b>
        <p className="muted">No diagram yet for this chord.</p>
        <ChordTheory chord={chord} />
        <a href={'https://www.google.com/search?q=' + encodeURIComponent(chord + ' guitar chord')} target="_blank" rel="noreferrer">
          Look it up
        </a>
      </div>
    )
  }

  const shape = shapes[Math.min(i, shapes.length - 1)]

  return (
    <div className="diagram-box">
      <b className="diagram-name">{chord}</b>
      <DiagramPic shape={shape} label={`How to play ${chord}`} />
      <div className="diagram-side">
      {/* How this shape sounds (#77): all strings together, or string by string */}
      <div className="row sound-row">
        <button className="sound-btn" onClick={() => playShape(shape)}><Icon name="sound" size={18} /> Listen</button>
        <button className="link-btn" onClick={() => playShape(shape, 0.5)}>One by one</button>
        <ChordTheory chord={chord} />
      </div>
      {/* Title of this way to play it + ◀ ▶ to see the other ways */}
      <div className="row diagram-nav">
        {shapes.length > 1 && <button className="link-btn" aria-label="Previous shape" disabled={i === 0} onClick={() => setI(i - 1)}><Icon name="left" size={16} /></button>}
        <span className="shape-title">{shapeTitle(shape)}</span>
        {shapes.length > 1 && <button className="link-btn" aria-label="Next shape" disabled={i >= shapes.length - 1} onClick={() => setI(i + 1)}><Icon name="right" size={16} /></button>}
      </div>
      {shapes.length > 1 && <span className="muted small">{i + 1} of {shapes.length}</span>}
      <p className="muted small">1 index · 2 middle · 3 ring · 4 pinky</p>
      </div>
    </div>
  )
}

// Only the picture (also used in the quiz)
export function DiagramPic({ shape, label }) {
  const x = (s) => LEFT + s * GAP_X // string → x
  const y = (f) => TOP + (f - 0.5) * GAP_Y // fret → middle of that fret
  const startsHigh = shape.baseFret > 1
  return (
    <svg className="diagram-pic" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={label}>
      {/* frets (horizontal lines). Thick top line = the nut (only when starting at fret 1) */}
      {Array.from({ length: FRETS + 1 }, (_, f) => (
        <line key={'f' + f} x1={x(0)} x2={x(5)} y1={TOP + f * GAP_Y} y2={TOP + f * GAP_Y}
          className="d-line" strokeWidth={f === 0 && !startsHigh ? 5 : 1.5} />
      ))}
      {/* strings (vertical lines) */}
      {Array.from({ length: STRINGS }, (_, s) => (
        <line key={'s' + s} x1={x(s)} x2={x(s)} y1={TOP} y2={TOP + FRETS * GAP_Y} className="d-line" strokeWidth={1.5} />
      ))}
      {/* "3fr" = the picture starts at fret 3 */}
      {startsHigh && <text x={x(5) + 8} y={y(1) + 5} className="d-text small">{shape.baseFret}fr</text>}
      {/* above the nut: ✕ = don't play, ○ = play open */}
      {shape.frets.map((f, s) =>
        f === -1 ? <text key={'t' + s} x={x(s)} y={TOP - 12} className="d-text" textAnchor="middle">×</text>
        : f === 0 ? <circle key={'t' + s} cx={x(s)} cy={TOP - 17} r={6} className="d-open" /> : null
      )}
      {/* barre: one finger across several strings */}
      {(shape.barres || []).map((b) => {
        const on = shape.frets.map((f, s) => (f === b ? s : -1)).filter((s) => s >= 0)
        if (on.length < 2) return null
        return <rect key={'b' + b} x={x(on[0]) - 9} y={y(b) - 9} width={x(on.at(-1)) - x(on[0]) + 18} height={18} rx={9} className="d-dot" />
      })}
      {/* finger dots with the finger number (1 = index … 4 = pinky) */}
      {shape.frets.map((f, s) =>
        f > 0 ? (
          <g key={'d' + s}>
            <circle cx={x(s)} cy={y(f)} r={9} className="d-dot" />
            {shape.fingers[s] > 0 && <text x={x(s)} y={y(f) + 4} className="d-finger" textAnchor="middle">{shape.fingers[s]}</text>}
          </g>
        ) : null
      )}
    </svg>
  )
}
