import { useEffect, useRef, useState } from 'react'
import { chordTheory } from '../logic/theory.js'
import { chordShapes } from '../logic/diagrams.js'
import { playShape, stopSound } from '../logic/sound.js'
import Icon from './Icon.jsx'

// The "Theory" button next to Listen (#108): opens a short theory explanation. No text for a rare chord → no button.
export default function ChordTheory({ chord }) {
  const [open, setOpen] = useState(false)
  const t = chordTheory(chord)
  if (!t) return null
  return (
    <>
      <button className="theory-btn" aria-label={`Theory: ${t.main}`} onClick={() => setOpen(true)}><Icon name="note" size={18} /> Theory</button>
      {open && <Sheet t={t} chord={chord} close={() => setOpen(false)} />}
    </>
  )
}

function Sheet({ t, chord, close }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    if (!el.open) el.showModal()
    return () => stopSound()
  }, [])
  const listen = (name) => {
    const shape = chordShapes(name)[0]
    return shape && (
      <button className="link-btn" onClick={() => playShape(shape)}><Icon name="sound" size={18} /> {name === chord ? t.main : name}</button>
    )
  }
  return (
    <dialog ref={ref} className="theory" aria-label={`Theory: ${t.main}`} onClose={close} onClick={(e) => { if (e.target === ref.current) ref.current.close() }}>
      <div className="theory-body">
        <div className="row">
          <span className="grow"><b className="theory-name">{t.main}</b> <span className="muted">{t.name}</span></span>
          <button className="link-btn" onClick={() => ref.current.close()}>Close</button>
        </div>
        <h3>The notes</h3>
        <div className="theory-notes">
          {t.notes.map((n) => <span key={n.step}><b>{n.note}</b>{n.role}</span>)}
        </div>
        <h3>{t.main} or {t.other}?</h3>
        <p>{t.change}</p>
        <div className="row theory-listen">{listen(t.other)}{listen(chord)}</div>
        <h3>Why it sounds like that</h3>
        <p>{t.why}</p>
        {t.bass && <><h3>The bass note</h3><p>{t.bass}</p></>}
        <p className="muted small">1 fret = the smallest step on the guitar.</p>
      </div>
    </dialog>
  )
}
