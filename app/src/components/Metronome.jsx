import { useEffect, useRef, useState } from 'react'
import { startMetronome, tapTempo, MIN_BPM, MAX_BPM } from '../logic/metronome.js'
import { stopSound } from '../logic/sound.js'
import { usePersistentState } from '../storage.js'

// The metronome running in the background of a screen (#114). onBeat(total beat number) for screens that count beats.
export function useMetronome(onBeat) {
  const [bpm, setBpmState] = usePersistentState('metronomeBpm', 80) // this device only
  const [beats, setBeats] = usePersistentState('metronomeBeats', 4)
  const [beat, setBeat] = useState(-1) // -1 = stopped
  const run = useRef(null)
  const beatsRef = useRef(beats)
  const onBeatRef = useRef(onBeat)
  useEffect(() => { onBeatRef.current = onBeat })
  useEffect(() => { beatsRef.current = beats }, [beats])
  const stop = () => {
    run.current?.stop()
    run.current = null
    setBeat(-1)
  }
  useEffect(() => stop, [])
  // (#237) Leaving the page closes the sound engine (#236) → the clicks stop. Show "Start" again instead of a silent "Stop".
  useEffect(() => {
    const hide = () => { if (document.hidden && run.current) stop() }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [])
  const setBpm = (b) => {
    const v = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(b)))
    setBpmState(v)
    run.current?.setBpm(v)
  }
  const start = () => {
    stop()
    stopSound()
    run.current = startMetronome({ bpm, beats: beatsRef, onBeat: (n) => { setBeat(n); onBeatRef.current?.(n) } })
  }
  return { bpm, setBpm, beats, setBeats, beat, on: beat >= 0 || !!run.current, start, stop }
}

// Speed + beats + start / stop
export function MetronomeControls({ m, showBeats = true }) {
  const taps = useRef([])
  function tap() {
    const now = performance.now()
    taps.current = [...taps.current.filter((t) => now - t < 3000), now].slice(-6)
    const b = tapTempo(taps.current)
    if (b) m.setBpm(b)
  }
  return (
    <div className="metro">
      <div className="metro-speed">
        <button className="metro-step" aria-label="Slower" onClick={() => m.setBpm(m.bpm - 5)}>−</button>
        <span className="metro-bpm"><b>{m.bpm}</b><span>beats a minute</span></span>
        <button className="metro-step" aria-label="Faster" onClick={() => m.setBpm(m.bpm + 5)}>+</button>
      </div>
      <input type="range" className="metro-range" min={MIN_BPM} max={MAX_BPM} value={m.bpm} aria-label="Speed" onChange={(e) => m.setBpm(Number(e.target.value))} />
      {showBeats && (
        <div className="filters metro-beats" role="group" aria-label="Beats in a bar">
          {[2, 3, 4].map((n) => (
            <button key={n} className={m.beats === n ? 'filter active' : 'filter'} aria-pressed={m.beats === n} onClick={() => m.setBeats(n)}>{n} beats</button>
          ))}
          <button className="filter" onClick={tap}>Tap</button>
        </div>
      )}
      <button className={m.on ? 'primary metro-go on' : 'primary metro-go'} onClick={m.on ? m.stop : m.start}>{m.on ? 'Stop' : 'Start'}</button>
    </div>
  )
}

// One light per beat; the first one is bigger
export function BeatDots({ beat, beats }) {
  return (
    <div className="beat-dots" aria-hidden="true">
      {Array.from({ length: beats }, (_, i) => (
        <span key={i} className={(i === 0 ? 'first' : '') + (beat >= 0 && beat % beats === i ? ' lit' : '')} />
      ))}
    </div>
  )
}

export default function Metronome() {
  const m = useMetronome()
  return (
    <div className="metro-box">
      <BeatDots beat={m.beat} beats={m.beats} />
      <MetronomeControls m={m} />
    </div>
  )
}

// On the song page: closed until you open it
export function MetronomeToggle() {
  const [open, setOpen] = useState(false)
  return open ? (
    <section className="panel">
      <div className="row"><h3 className="grow">Metronome</h3><button className="link-btn" onClick={() => setOpen(false)}>Close</button></div>
      <Metronome />
    </section>
  ) : (
    <button className="link-btn" onClick={() => setOpen(true)}>Metronome</button>
  )
}
