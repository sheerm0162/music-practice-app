import { useState } from 'react'
import Hero from '../components/Hero.jsx'
import Icon from '../components/Icon.jsx'
import { ChordPick } from '../components/Art.jsx'
import { weekChoices, MAX_WEEK_SONGS } from '../logic/today.js'
import { songKey, missingChords } from '../logic/songs.js'
import { stageOf } from '../logic/songbook.js'

// This week's goal (#118): choose 1–3 songs with this week's chord. The app plays them easiest first;
// fewer than 3 → it adds the rest.
const LEVEL_NAME = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }
const SHOW = 12
export default function WeekPick({ plan, library, knownChords, marks, onSave, goBack }) {
  const chord = plan?.weekChord
  const choices = weekChoices(library, knownChords, marks, chord).slice(0, SHOW)
  const [picked, setPicked] = useState(() => (plan?.weekPicked ? plan.weekSongs.filter((k) => choices.some((s) => songKey(s) === k)) : []))
  if (!chord) return <div className="page"><button className="back" onClick={goBack}>← Back</button><p className="muted">No new chord this week.</p></div>
  const toggle = (k) => setPicked(picked.includes(k) ? picked.filter((x) => x !== k) : picked.length < MAX_WEEK_SONGS ? [...picked, k] : picked)
  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <Hero tone="orange" kicker="This week's goal" title={`Play a song with ${chord}`} sub={`Choose 1–${MAX_WEEK_SONGS} songs. We'll go from the easiest to the hardest.`} art={<ChordPick chord={chord} size={84} />} />
      <ul className="week-list">
        {choices.map((s) => {
          const key = songKey(s)
          const on = picked.includes(key)
          const other = missingChords(s, knownChords).filter((c) => c !== chord)
          return (
            <li key={key}>
              <button className={on ? 'week-pick on' : 'week-pick'} aria-pressed={on} disabled={!on && picked.length >= MAX_WEEK_SONGS} onClick={() => toggle(key)}>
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
      <p className="muted small">{picked.length === 0 ? 'Choose at least 1 song.' : picked.length < MAX_WEEK_SONGS ? `${picked.length} chosen – we'll add ${MAX_WEEK_SONGS - picked.length} more for later in the week.` : `${picked.length} chosen.`}</p>
      <button className="primary wide" disabled={picked.length === 0} onClick={() => onSave(picked)}>Save my songs</button>
    </div>
  )
}
