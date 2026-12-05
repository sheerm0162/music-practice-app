import { useEffect, useRef, useState } from 'react'
import { PICKING, STRUMMING, startPattern } from '../logic/picking.js'
import { chordShapes } from '../logic/diagrams.js'
import { stopSound } from '../logic/sound.js'
import { usePersistentState } from '../storage.js'

// (#276) Play along (Sheer's idea, design P1): a closed music-player card above the song's chords. Open → the app plays
// THIS song's chords in order (the order they first appear on the chord page – usually the verse), one chord a bar, with
// the strum or picking pattern you choose, and you play with it. The pattern is a suggestion: the chord pages don't say
// how the recording strums. Uses the strumming trainer's sound (logic/picking.js, #127).
const MAX_CHORDS = 8 // a long chord list → the first 8 (the start of the song), so one round stays short
const START_BPM = 60
const DEFAULT = { strum: 'pop', pick: 'arp' }

export default function PlayAlong({ chords, startOpen = false }) {
  const playable = [...new Set(chords)].filter((c) => chordShapes(c).length).slice(0, MAX_CHORDS)
  const [open, setOpen] = useState(startOpen)
  const [kind, setKind] = usePersistentState('playAlongKind', 'strum')
  const [pids, setPids] = usePersistentState('playAlongPatterns', DEFAULT)
  const [bpm, setBpmState] = useState(START_BPM) // every song starts slow
  const [step, setStep] = useState(-1) // -1 = stopped
  const run = useRef(null)

  const patterns = kind === 'pick' ? PICKING : STRUMMING
  const pattern = patterns.find((p) => p.id === pids?.[kind]) || patterns.find((p) => p.id === DEFAULT[kind]) || patterns[0]
  const len = pattern.steps.length
  const bar = step < 0 ? -1 : Math.floor(step / len) % playable.length
  const at = step < 0 ? -1 : step % len
  const rounds = step < 0 ? 0 : Math.floor(step / (len * playable.length))

  const stop = () => { run.current?.stop(); run.current = null; setStep(-1) }
  useEffect(() => stop, [])
  // Leaving the app closes the sound engine → stop, so "Start" shows again (like the strumming trainer, #237)
  useEffect(() => {
    const hide = () => { if (document.hidden && run.current) stop() }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [])
  function start() {
    stop()
    stopSound()
    const shapes = playable.map((c) => chordShapes(c)[0])
    run.current = startPattern({ kind, pattern, shapes, bpm, click: true, onStep: setStep })
  }
  // A new pattern / strum-pick while playing → start again with it
  useEffect(() => { if (run.current) start() }, [kind, pattern.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const setBpm = (b) => {
    const v = Math.min(160, Math.max(40, b))
    setBpmState(v)
    run.current?.setBpm(v)
  }
  const toggle = () => { if (open) stop(); setOpen(!open) }

  if (playable.length < 2) return null // one chord (or no diagrams) – nothing to switch between
  const playing = step >= 0
  const counts = pattern.steps.map((_, i) => (i % pattern.sub === 0 ? String(i / pattern.sub + 1) : '&'))
  const pickLabel = (s) => s.map((x) => (x === 'B' || x === 'B2' ? 'B' : x)).join('+')

  return (
    <section className={'play-along' + (open ? ' open' : '')} aria-label="Play along">
      <button className="pa-bar" onClick={toggle} aria-expanded={open}>
        <span className="pa-play" aria-hidden="true">{playing ? '■' : '▶'}</span>
        <span className="pa-t">
          <b>Play along</b>
          <span className="pa-bars" aria-hidden="true">
            {playable.map((c, i) => <i key={i} className={playing && i <= bar ? 'on' : ''} />)}
          </span>
          <small dir="ltr">{playable.join(' · ')}{open ? '' : ' · tap to open'}</small>
        </span>
        <span className="pa-bpm"><b>{bpm}</b><small>BPM</small></span>
      </button>

      {open && (
        <div className="pa-body">
          <p className="pa-how"><b>How it works:</b> the app plays this song's chords in order, one chord a bar, with the {kind === 'pick' ? 'picking' : 'strum'} you choose. Play with it. After 4 clean rounds, go a little faster.</p>
          <div className="pa-chords" dir="ltr">
            {playable.map((c, i) => (
              <span key={i} className={i === bar ? 'on' : playing && i === (bar + 1) % playable.length ? 'next' : ''}>{c}</span>
            ))}
          </div>
          <div className="pa-steps" dir="ltr" style={{ gridTemplateColumns: `repeat(${len}, 1fr)` }}>
            {pattern.steps.map((s, i) => (
              <span key={i} className={i === at ? 'on' : ''}>
                {kind === 'pick' ? pickLabel(s) : s === 'D' ? '↓' : s === 'U' ? '↑' : '·'}
                <small>{counts[i]}</small>
              </span>
            ))}
          </div>
          <div className="pa-ctl">
            <button className="pa-go" onClick={playing ? stop : start}>{playing ? '■ Stop' : '▶ Start'}</button>
            <span className="pa-seg" role="group" aria-label="Strum or pick">
              <button aria-pressed={kind === 'strum'} onClick={() => setKind('strum')}>Strum</button>
              <button aria-pressed={kind === 'pick'} onClick={() => setKind('pick')}>Pick</button>
            </span>
            <select aria-label="Pattern" value={pattern.id} onChange={(e) => setPids({ ...DEFAULT, ...pids, [kind]: e.target.value })}>
              {patterns.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.level}</option>)}
            </select>
          </div>
          <div className="pa-speed">
            <label htmlFor="pa-speed">Speed</label>
            <input id="pa-speed" type="range" min="40" max="140" step="1" value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
            <span className="pa-bpm-v">{bpm} BPM</span>
          </div>
          <p className="pa-status" role="status">
            {!playing ? `Starts slow (${START_BPM}). Tip: ${pattern.tip}`
              : rounds >= 4 ? <>{rounds} rounds – nice! <button className="pa-faster" onClick={() => setBpm(bpm + 5)}>Go faster (+5)</button></>
              : `Round ${rounds + 1} · bar ${bar + 1} of ${playable.length}`}
          </p>
          {chords.length > playable.length && <p className="pa-note">Playing the first {playable.length} chords of the song.</p>}
        </div>
      )}
    </section>
  )
}
