import { useState } from 'react'
import Icon from './Icon.jsx'
import { myPoints, songProgress } from '../logic/points.js'
import { usePersistentState } from '../storage.js'

// My Profile (#115): my level + points, and progress per song.
export function LevelCard(props) {
  const [quizBest] = usePersistentState('quizBest', {})
  const [pointsLog] = usePersistentState('pointsLog', {}) // (#202)
  const [open, setOpen] = useState(false)
  const p = myPoints({ ...props, quizBest, pointsLog })
  return (
    <section className="level-card">
      <div className="level-top">
        <span className="level-badge" aria-hidden="true">{p.level}</span>
        <span className="grow">
          <span className="card-kicker">Level {p.level}</span>
          <b>{p.name}</b>
        </span>
        <span className="level-points"><b>{p.total.toLocaleString('en')}</b><span>points</span></span>
      </div>
      <span className="streak-bar"><span style={{ width: p.percent + '%' }} /></span>
      <span className="level-next">{p.nextName ? `${p.toNext} points to ${p.nextName}` : 'Top level – rockstar!'}</span>
      <button className="level-how" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Hide' : 'How I get points'} <Icon name="right" size={16} className={open ? 'turned-up' : 'turned'} /></button>
      {open && (
        <ul className="level-parts">
          {p.parts.map((x) => (
            <li key={x.id}><span className="grow">{x.label} <span className="level-each">({x.each} each)</span></span><span>{x.count}</span><b>{x.points}</b></li>
          ))}
        </ul>
      )}
    </section>
  )
}

const STAGE = { learning: 'Learning', wish: 'Want to learn', known: 'Learned' }
const SHOW = 6
export function SongProgress({ library, marks, knownChords, onOpenSong }) {
  const [all, setAll] = useState(false)
  const list = songProgress(library, marks, knownChords)
  return (
    <section className="panel">
      <h3>My songs progress</h3>
      {list.length === 0 ? (
        <p className="muted">Mark songs as Want to learn, Learning or Learned to see them here.</p>
      ) : (
        <ul className="song-progress">
          {(all ? list : list.slice(0, SHOW)).map(({ song, stage, know, total, percent }) => (
            <li key={song.title + song.artist}>
              <button onClick={() => onOpenSong(song)}>
                <span className="grow">
                  <b dir="auto">{song.title}</b>
                  <span className="muted small">{STAGE[stage]} · {stage === 'known' ? 'Done' : total ? `${know} of ${total} chords` : 'No chords yet'}</span>
                  <span className={'sp-bar ' + stage}><span style={{ width: percent + '%' }} /></span>
                </span>
                <span className="sp-num">{stage === 'known' ? <Icon name="check" size={18} /> : percent + '%'}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {list.length > SHOW && <button className="link-btn" onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${list.length}`}</button>}
    </section>
  )
}
