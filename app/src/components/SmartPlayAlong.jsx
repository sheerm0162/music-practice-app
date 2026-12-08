import { useEffect, useRef, useState } from 'react'
import { startSmart, stopSmart, nudgeSmart } from '../logic/smartPlayer.js'
import { stopSound } from '../logic/sound.js'

// (8 Dec, demo only) Smart play along for the hand-checked songs (demo/playalong-best.json): the whole song in its real
// order and timing, the record's speed and key, and the song's own strum feel per part. Count-in, "🎤 Singing starts now"
// to sync with the real record, and ◀ ▶ to fine-tune. Other songs keep the simple PlayAlong.
const CNT = ['1', 'e', '&', 'a']

export default function SmartPlayAlong({ song, pageCapo = 0, startOpen = false }) {
  const [open, setOpen] = useState(startOpen)
  const [kind, setKind] = useState('strum')
  const [click, setClick] = useState(false)
  const [countIn, setCountIn] = useState(true)
  const [bpm, setBpm] = useState(song.bpm)
  // (8 Dec) capo switch: off = no capo, the song page's chords; on = the record's key (capo on fret N). Starts like the song page.
  const [capoOn, setCapoOn] = useState(!!song.capo && pageCapo === song.capo)
  const [idx, setIdx] = useState(-1) // chord playing now (-1 = stopped)
  const [arrows, setArrows] = useState(null) // { pat, at, kind }
  const opts = useRef({})
  opts.current = { bpm, kind, click, countIn, capo: capoOn ? song.capo : 0 }
  const strip = useRef(null)

  const tl = song.tl
  const playing = idx >= 0

  useEffect(() => () => stopSmart(), [])
  useEffect(() => {
    const hide = () => { if (document.hidden) stopSmart() }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [])
  useEffect(() => {
    if (idx < 0 || !strip.current) return
    const el = strip.current.querySelector(`[data-i="${idx}"]`)
    if (el) strip.current.scrollLeft = el.offsetLeft - strip.current.clientWidth / 2 + el.clientWidth / 2
  }, [idx])

  const ui = {
    bpm: () => opts.current.bpm,
    kind: () => opts.current.kind,
    click: () => opts.current.click,
    countIn: () => opts.current.countIn,
    transpose: () => opts.current.capo,
    show: (i) => setIdx(i),
    arrows: (pat, at, k) => setArrows({ pat, at, k }),
    done: () => { setIdx(-1); setArrows(null) },
  }
  const play = (from = 0, opt = {}) => { stopSound(); startSmart(song, ui, from, opt) }
  const toggle = () => { if (open) stopSmart(); setOpen(!open) }

  // the 16 steps of the bar playing now (strum arrows, or the strings when picking)
  let cells = null
  if (arrows) {
    const { pat, at, k } = arrows
    const bar = Math.floor((at % pat.length) / 16) * 16
    cells = Array.from({ length: 16 }, (_, j) => {
      const tok = pat[bar + j] || '-'
      const sym = k === 'pick' ? (tok === '' || tok === '-' ? '·' : tok) : { D: '↓', d: '↓', U: '↑', u: '↑', M: '↓', x: '✕' }[tok] || '·'
      const soft = /^[du]$/.test(tok)
      return <span key={j} className={(j === at % 16 ? 'on' : '') + (soft ? ' soft' : '')}>{sym}<small>{j % 4 ? CNT[j % 4] : j / 4 + 1}</small></span>
    })
  }

  let lastPart = null
  return (
    <section className={'play-along smart' + (open ? ' open' : '')} aria-label="Play along">
      <button className="pa-bar" onClick={toggle} aria-expanded={open}>
        <span className="pa-play" aria-hidden="true">{playing ? '■' : '▶'}</span>
        <span className="pa-t">
          <b>Play along · like the record</b>
          <small>{playing ? (tl[idx][2] || '') + ' · ' + tl[idx][0] : `Whole song · its own strum${open ? '' : ' · tap to open'}`}</small>
        </span>
        <span className="pa-bpm"><b>{Math.round(bpm)}</b><small>BPM</small></span>
      </button>

      {open && (
        <div className="pa-body">
          <div className="pa-now" dir="ltr">
            <span className="pa-cur">{playing ? tl[idx][0] : '–'}</span>
            <span className="pa-nxt">{playing && tl[idx + 1] ? 'next: ' + tl[idx + 1][0] : ''}</span>
            <span className="pa-part">{playing ? tl[idx][2] : ''}</span>
          </div>
          {cells && <div className="pa-steps" dir="ltr" style={{ gridTemplateColumns: 'repeat(16, 1fr)' }}>{cells}</div>}
          <div className="pa-strip" dir="ltr" ref={strip} aria-label="The song's chords – tap one to play from there">
            {tl.map(([c, beats, part], i) => {
              const label = part && part !== lastPart ? part : null
              lastPart = part
              return (
                <span key={i} className="pa-cell">
                  {label && <em onClick={() => play(i)}>{label}</em>}
                  <button data-i={i} className={i === idx ? 'on' : playing && i < idx ? 'done' : ''} style={{ minWidth: Math.max(30, beats * 10) }} onClick={() => play(i)}>{c}</button>
                </span>
              )
            })}
          </div>
          <div className="pa-ctl">
            <button className="pa-go" onClick={playing ? stopSmart : () => play(0)}>{playing ? '■ Stop' : '▶ Start'}</button>
            <span className="pa-seg" role="group" aria-label="Strum or pick">
              <button aria-pressed={kind === 'strum'} onClick={() => setKind('strum')}>Strum</button>
              <button aria-pressed={kind === 'pick'} onClick={() => setKind('pick')}>Pick</button>
            </span>
            <label className="pa-chk"><input type="checkbox" checked={click} onChange={(e) => setClick(e.target.checked)} /> Click</label>
            <label className="pa-chk"><input type="checkbox" checked={countIn} onChange={(e) => setCountIn(e.target.checked)} /> Count-in</label>
          </div>
          {song.capo > 0 && (
            <label className="pa-chk pa-capo"><input type="checkbox" checked={capoOn} onChange={(e) => setCapoOn(e.target.checked)} /> With the record: capo on fret {song.capo}</label>
          )}
          {song.sing != null && <div className="pa-ctl">
            <button className="pa-go pa-sing" onClick={() => play(0, { sing: song.sing })}>🎤 Singing starts now</button>
            <span className="pa-seg" role="group" aria-label="Fine-tune">
              <button onClick={() => nudgeSmart(-0.05)} aria-label="Guitar a little earlier">◀ earlier</button>
              <button onClick={() => nudgeSmart(0.05)} aria-label="Guitar a little later">later ▶</button>
            </span>
          </div>}
          <div className="pa-speed">
            <label htmlFor="spa-speed">Speed</label>
            <input id="spa-speed" type="range" min="40" max="200" step="0.01" value={bpm} onChange={(e) => setBpm(Number(e.target.value))} />
            <span className="pa-bpm-v">{Math.round(bpm)} BPM</span>
          </div>
          <p className="pa-note">{song.capo > 0 && !capoOn ? `No capo: easy chords, ${song.capo === 1 ? '1 fret' : song.capo + ' frets'} lower than the record. To play with the real song, turn on the capo.`
            : song.sing != null ? 'Play with the real song: start it, and tap 🎤 the moment the singing starts.' : 'Plays the whole song at the record\'s speed.'}</p>
        </div>
      )}
    </section>
  )
}
