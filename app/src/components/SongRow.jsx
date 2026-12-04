import { useRef, useState } from 'react'
import { missingChords, songKey, chordSiteLink } from '../logic/songs.js'
import { bestCapo } from '../logic/capo.js'
import { noGuitarVersion } from '../logic/match.js'
import { useCapoSetting, useGuitarSetting } from '../settings.js'
import { canFrame } from '../logic/frame.js'
import { recommendedGuitar, guitarMark } from '../logic/guitar.js'
import { stageOf, withStage } from '../logic/songbook.js'
import { learned, toast } from '../celebrate.js'
import Icon from './Icon.jsx'

const MAX_CHIPS = 6
const SWIPE = 84 // how far (px) counts as a swipe
const LONG = 170 // a long swipe (phones, to the left)

// Phones + tablets (touch): no star – swipe left = Wishlist, a longer swipe left = Learning (#94).
export const TOUCH = window.matchMedia('(hover: none) and (pointer: coarse)').matches
const ACTIONS = {
  known: { icon: 'check', label: 'Learned', toast: 'Learned!' },
  learning: { icon: 'book', label: 'Learning', toast: 'Moved to Learning' },
  wish: { icon: 'star', label: 'Wishlist', toast: 'Added to your wishlist' },
  unwish: { icon: 'star', label: 'Remove', toast: 'Removed from your wishlist' },
}
function swipeAction(mx, stage) {
  if (mx > 0) return 'known'
  if (!TOUCH || mx <= -LONG) return 'learning'
  return stage === 'wish' ? 'unwish' : 'wish'
}

// One song in a list: status, name, chord tags (missing = red), play button, songbook star.
// Swipe right = Learned. Swipe left = Learning (computer) / Wishlist (touch). Same choices are on the song page.
export const SWIPE_HELP = TOUCH ? 'swipe right = Learned, left = Wishlist, long left = Learning' : 'swipe right = Learned, left = Learning'

export default function SongRow({ song, knownChords, marks, setMarks, onOpenSong }) {
  const key = songKey(song)
  const stage = stageOf(marks[key])
  const missing = missingChords(song, knownChords)
  // Not playable as written? Maybe with a capo (v0.4) → show the easy chords + "Capo N". Only if the capo switch is on.
  const { useCapo } = useCapoSetting()
  const capo = useCapo && missing && missing.length > 0 ? bestCapo(song, knownChords) : null
  const withCapo = capo && capo.missing.length === 0
  const status = missing === null ? 'none' : missing.length === 0 || withCapo ? 'canPlay' : 'notYet'
  // Recommended guitar (v0.5): in lists, show the mark only when it's NOT my guitar (less noise).
  const { guitar, overrides } = useGuitarSetting()
  const rec = recommendedGuitar(song, key, overrides)
  const showGuitar = rec && !rec.soft && rec.type !== guitar // soft marks only on the song page (#50)

  // Short rows: missing chords first, the rest as "+N" (all of them are on the song page)
  const list = (withCapo ? capo.chords : song.chords) || []
  const shownChords = withCapo ? list : [...list].sort((a, b) => missing.includes(b) - missing.includes(a))

  // ---- swipe ----
  const [dx, setDx] = useState(0)
  const drag = useRef(null) // { x, y, id, on }
  const justSwiped = useRef(false)

  function setStage(next, e) {
    if (next === stage) return toast('Already in ' + ACTIONS[next].label)
    const before = marks[key]
    setMarks((m) => withStage(m, key, next === 'unwish' ? null : next))
    if (next === 'known') {
      const r = e.currentTarget.getBoundingClientRect()
      learned(r.left + r.width / 2, r.top + r.height / 2)
    }
    toast(ACTIONS[next].toast, () => setMarks((m) => ({ ...m, [key]: before || {} })))
  }
  function down(e) {
    if (e.button > 0) return
    justSwiped.current = false
    drag.current = { x: e.clientX, y: e.clientY, on: false }
  }
  function move(e) {
    const d = drag.current
    if (!d) return
    const mx = e.clientX - d.x
    const my = e.clientY - d.y
    if (!d.on) {
      if (Math.abs(my) > 12 && Math.abs(my) > Math.abs(mx)) return void (drag.current = null) // scrolling
      if (Math.abs(mx) < 14 || Math.abs(mx) < Math.abs(my) * 1.5) return
      d.on = true
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    setDx(Math.max(TOUCH ? -220 : -130, Math.min(130, mx)))
  }
  function up(e) {
    const d = drag.current
    drag.current = null
    if (!d?.on) return
    justSwiped.current = true
    setTimeout(() => (justSwiped.current = false), 350)
    const mx = e.clientX - d.x
    setDx(0)
    if (e.type === 'pointerup' && Math.abs(mx) >= SWIPE) setStage(swipeAction(mx, stage), e)
  }
  // A swipe must not also open the song.
  function stopClick(e) {
    if (!justSwiped.current) return
    justSwiped.current = false
    e.preventDefault()
    e.stopPropagation()
  }

  const action = dx === 0 ? null : swipeAction(dx, stage)

  return (
    <li className={'song-swipe' + (action ? ' to-' + action + (dx < 0 ? ' to-left' : '') : '') + (Math.abs(dx) >= SWIPE ? ' ready' : '')}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onClickCapture={stopClick}>
      {dx !== 0 && (
        <span className="swipe-hint">
          <Icon name={ACTIONS[action].icon} size={20} /> {ACTIONS[action].label}
        </span>
      )}
      <div className={'song-row ' + status} style={dx ? { transform: `translateX(${dx}px)`, transition: 'none' } : undefined}>
        <span className="song-status" title={status === 'canPlay' ? 'You can play it' : status === 'notYet' ? 'Not yet' : 'No chords yet'}>
          {status === 'canPlay' ? <Icon name="check" size={15} /> : status === 'notYet' ? <Icon name="lock" size={15} /> : <Icon name="note" size={15} />}
        </span>
        <div className="song-info clickable" onClick={() => onOpenSong(song)} title="Open song page">
          {/* (#260) dir="auto": a long Hebrew name lost its BEGINNING (cut on the wrong side), numbers / "(Live)" jumped sides */}
          <span className="song-title" dir="auto">{song.title}</span>
          <span className="song-artist">
            <bdi>{song.artist}</bdi>
            {song.cover && <span title={`Chords from another version: ${song.cover} – please check`}> · <Icon name="mic" size={12} /> {song.cover}</span>}
            {song.sample && <span className="sample-tag">Sample</span>}
            {song.original && ' · original song\'s chords'}
            {status === 'none' && (noGuitarVersion(song) ? ' · no guitar version' : ' · no chords yet')}
            {showGuitar && <span className="guitar-tag" title={guitarMark(rec.type)}> · <Icon name={rec.type === 'electric' ? 'bolt' : 'guitar'} size={12} /> {rec.type}</span>}
          </span>
          {stage && (TOUCH || stage !== 'wish') && <span className={'stage-tag ' + stage}>{ACTIONS[stage].label}</span>}
          {song.chords && (
            <div className="chip-row">
              {withCapo && <span className="chip capo">Capo {capo.capo}</span>}
              {shownChords.slice(0, MAX_CHIPS).map((c) => (
                <span key={c} className={!withCapo && missing.includes(c) ? 'chip missing' : 'chip'}>{c}</span>
              ))}
              {shownChords.length > MAX_CHIPS && <span className="chip">+{shownChords.length - MAX_CHIPS}</span>}
            </div>
          )}
        </div>
        {!TOUCH && (!stage || stage === 'wish') && (
          <button className={stage ? 'star-btn on' : 'star-btn'} aria-pressed={!!stage} aria-label="Want to learn (wishlist)" title="Wishlist"
            onClick={() => setMarks((m) => withStage(m, key, stage ? null : 'wish'))}>
            <Icon name="star" size={22} fill={!!stage} />
          </button>
        )}
        {/* Play: Tab4u song → our song page with the chords open (#67). Other sites → the exact chord page.
            Songs without a saved page get a search on the site. */}
        {canFrame(song) ? (
          <button className="play-btn" aria-label="Play now" title="Play now – chords + lyrics" onClick={() => onOpenSong({ ...song, play: true })}><Icon name="play" size={16} /></button>
        ) : (
          <a className={song.url ? 'play-btn' : 'play-btn search-link'} draggable={false} href={chordSiteLink(song).href} target="_blank" rel="noreferrer"
            aria-label={song.url ? 'Play now' : 'Search chords'} title={song.url ? 'Play now – open chords + lyrics' : 'Search chords for this song'}>
            <Icon name={song.url ? 'play' : 'search'} size={16} />
          </a>
        )}
      </div>
    </li>
  )
}
