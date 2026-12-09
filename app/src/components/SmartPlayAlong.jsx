import { useEffect, useRef, useState } from 'react'
import { startSmart, stopSmart } from '../logic/smartPlayer.js'
import { stopSound } from '../logic/sound.js'

// (8 Dec, demo only) Smart play along for the hand-checked songs (demo/playalong-best.json): the whole song in its real
// order and timing, the record's speed and key, and the song's own strum feel per part. Other songs keep the simple PlayAlong.
// (9 Dec) Design B "Player" (Sheer's pick): big chord in the middle, play button under it, the least info. Count-in always on,
// click off, no 🎤 / ◀ ▶, speed by "− Slower / Faster +" (5 BPM a tap) and "Song speed". Strum / Pick opens on what the record does.
const CNT = ['1', 'e', '&', 'a']

export default function SmartPlayAlong({ song, title = '', artist = '', pageCapo = 0, startOpen = false }) {
  const [open, setOpen] = useState(startOpen)
  const [kind, setKind] = useState(song.kind || 'strum')
  const [bpm, setBpm] = useState(song.bpm)
  // (8 Dec) capo switch: off = no capo, the song page's chords; on = the record's key (capo on fret N). Starts like the song page.
  const [capoOn, setCapoOn] = useState(!!song.capo && pageCapo === song.capo)
  const [idx, setIdx] = useState(-1) // chord playing now (-1 = stopped)
  const [arrows, setArrows] = useState(null) // { pat, at, kind }
  const opts = useRef({})
  opts.current = { bpm, kind, capo: capoOn ? song.capo : 0 }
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
    click: () => false,
    countIn: () => true,
    transpose: () => opts.current.capo,
    show: (i) => setIdx(i),
    arrows: (pat, at, k) => setArrows({ pat, at, k }),
    done: () => { setIdx(-1); setArrows(null) },
  }
  const play = (from = 0) => { stopSound(); startSmart(song, ui, from) }
  const step = (d) => setBpm((b) => (d ? Math.min(200, Math.max(40, Math.round(b + d))) : song.bpm))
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
    <section className={'play-along smart b' + (open ? ' open' : '')} aria-label="Play along">
      <button className="pa-bar" onClick={toggle} aria-expanded={open}>
        <span className="pa-play" aria-hidden="true">{playing ? '■' : '▶'}</span>
        <span className="pa-t">
          <b>Play along · like the record</b>
          <small>{playing ? (tl[idx][2] || '') + ' · ' + tl[idx][0] : open ? 'Whole song · its own strum' : 'Whole song · tap to open'}</small>
        </span>
      </button>

      {open && (
        <div className="pa-body">
          <div className="pa-now" dir="ltr">
            <span className="pa-cur">{playing ? tl[idx][0] : tl[0][0]}</span>
            <span className="pa-nxt">{playing && tl[idx + 1] ? 'next: ' + tl[idx + 1][0] : ''}</span>
            <span className="pa-part" dir="auto">{playing ? tl[idx][2] : ''}</span>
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
          <div className="pa-ctl pa-main">
            <button className={'pa-go' + (playing ? ' on' : '')} aria-pressed={playing} onClick={playing ? stopSmart : () => play(0)}>{playing ? '■ Stop' : '▶ Play'}</button>
          </div>
          <div className="pa-ctl pa-center">
            <span className="pa-seg" role="group" aria-label="Strum or pick">
              <button aria-pressed={kind === 'strum'} onClick={() => setKind('strum')}>Strum</button>
              <button aria-pressed={kind === 'pick'} onClick={() => setKind('pick')}>Pick</button>
            </span>
          </div>
          <div className="pa-ctl pa-center pa-spd">
            <button onClick={() => step(-5)}>− Slower</button>
            <output aria-live="polite">{Math.round(bpm)} BPM</output>
            <button onClick={() => step(5)}>Faster +</button>
            {Math.round(bpm) !== Math.round(song.bpm) && <button onClick={() => step(0)}>Song speed</button>}
          </div>
          {song.capo > 0 && (
            <label className="pa-chk pa-capo pa-center"><input type="checkbox" checked={capoOn} onChange={(e) => setCapoOn(e.target.checked)} /> With the record: capo on fret {song.capo}</label>
          )}
          {song.capo > 0 && !capoOn && <p className="pa-note">No capo: easy chords, {song.capo === 1 ? '1 fret' : song.capo + ' frets'} lower than the record.</p>}
          {title && <a className="pa-link" href={'https://www.youtube.com/results?search_query=' + encodeURIComponent(title + ' ' + artist)} target="_blank" rel="noopener noreferrer">Hear the real song ↗</a>}
        </div>
      )}
    </section>
  )
}
