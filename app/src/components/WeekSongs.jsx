import { useState } from 'react'
import { weekChoices } from '../logic/today.js'
import { songKey, missingChords } from '../logic/songs.js'
import { stageOf } from '../logic/songbook.js'
import Icon from './Icon.jsx'

// This week's songs (#117): the same 1–2 songs all week. Pick them from the songs with this week's chord.
const MAX = 2
const LEVEL_NAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }
export default function WeekSongs({ plan, library, knownChords, marks, onPick, onOpenSong }) {
  const [open, setOpen] = useState(false)
  const chord = plan.weekChord
  const choices = weekChoices(library, knownChords, marks, chord)
  const chosen = (plan.weekSongs || []).map((k) => library.find((s) => songKey(s) === k)).filter(Boolean)
  if (choices.length === 0 && chosen.length === 0) return null
  function toggle(key) {
    const keys = plan.weekSongs || []
    if (keys.includes(key)) onPick(keys.filter((k) => k !== key))
    else onPick([...keys, key].slice(-MAX)) // a 3rd song replaces the oldest
  }
  return (
    <section className="panel week-songs">
      <div className="row">
        <h3 className="grow">This week's songs with {chord}</h3>
        <button className="link-btn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Done' : 'Choose'}</button>
      </div>
      {!open && (chosen.length ? (
        <div className="chip-row">
          {chosen.map((s) => <button key={songKey(s)} className="chip big shown" dir="auto" onClick={() => onOpenSong({ ...s, play: true })}>{s.title}</button>)}
        </div>
      ) : <p className="muted small">Choose 1–2 songs to practice all week.</p>)}
      {open && (
        <>
          <p className="muted small">Pick up to {MAX}. Best first: your wishlist, easy songs, and songs with fewer chords (so {chord} is a big part).</p>
          <ul className="week-list">
            {choices.slice(0, 15).map((s) => {
              const key = songKey(s)
              const on = (plan.weekSongs || []).includes(key)
              const other = missingChords(s, knownChords).filter((c) => c !== chord)
              return (
                <li key={key}>
                  <button className={on ? 'week-pick on' : 'week-pick'} aria-pressed={on} onClick={() => toggle(key)}>
                    <span className="week-check">{on && <Icon name="check" size={16} />}</span>
                    <span className="grow">
                      <b dir="auto">{s.title}</b>
                      <span className="muted small">{s.artist} · {s.chords.length} chords{s.difficulty ? ' · ' + LEVEL_NAME[s.difficulty] : ''}{stageOf(marks[key]) === 'wish' ? ' · Wishlist' : ''}{other.length ? ' · also ' + other.join(', ') : ''}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </section>
  )
}
