import { useState } from 'react'
import Hero from '../components/Hero.jsx'
import Icon from '../components/Icon.jsx'
import { ChordPick } from '../components/Art.jsx'
import { weekChoices } from '../logic/today.js'
import { songKey, missingChords } from '../logic/songs.js'
import { stageOf } from '../logic/songbook.js'

// This week's goal (#118): choose 1–3 songs with this week's chord. The app plays them easiest first;
// fewer than 3 → it adds the rest.
const LEVEL_NAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }
const SHOW = 12
export default function WeekPick({ plan, library, knownChords, marks, onSave, goBack }) {
  const chord = plan?.weekChord
  const choices = weekChoices(library, knownChords, marks, chord).slice(0, SHOW)
  // (#214) ONE song, learned over the next days (Profile → Days to learn a song)
  const [picked, setPicked] = useState(() => (plan?.pickedSong ? [plan.pickedSong] : []))
  if (!chord) return <div className="page"><button className="back" onClick={goBack}>← Back</button><p className="muted">No chord to learn right now.</p></div>
  const toggle = (k) => setPicked(picked.includes(k) ? [] : [k])
  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <Hero tone="orange" kicker="Your song for this chord" title={`Play a song with ${chord}`} sub={`Choose 1 song. You'll learn it over ${plan?.goal || 3} practice days, a little each day.`} art={<ChordPick chord={chord} size={84} />} />
      <ul className="week-list">
        {choices.map((s) => {
          const key = songKey(s)
          const on = picked.includes(key)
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
      <p className="muted small">{picked.length === 0 ? 'Choose 1 song – easiest songs are on top.' : 'Great choice! Day 1 starts today.'}</p>
      <button className="primary wide" disabled={picked.length === 0} onClick={() => onSave(picked)}>Save my song</button>
    </div>
  )
}
