import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'

// (#200) How far the online chord search is: a bar + the time left. Two looks:
// sheet = slides up from the bottom (after importing / tapping "searching…") · card = a panel (Profile).
// finding = { total, left, found, start } from MainApp.findMissing
// (#269) Sheer: "it said 5 min, now it's 6" – the time left never goes up now. A safer first guess (15 s a song), then the
// real speed of this search, but never more than what was already shown for this search.
const shownMs = new Map() // start → the smallest time left shown so far
export function timeLeft({ total, left, start }) {
  const done = total - left
  const real = done >= 3 ? ((Date.now() - start) / done) * left : left * 15000
  const ms = Math.min(real, shownMs.get(start) ?? Infinity)
  shownMs.set(start, ms)
  const min = Math.round(ms / 60000)
  return min < 1 ? (left > 3 ? 'almost done' : 'less than a minute') : min === 1 ? 'about 1 min' : min < 60 ? `about ${min} min` : 'about an hour'
}

export default function SearchProgress({ finding, sheet = false, onClose }) {
  const [, tick] = useState(0)
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 5000); return () => clearInterval(t) }, [])
  const { total = 0, left = 0, found = 0 } = finding
  const percent = total ? Math.round(((total - left) / total) * 100) : 0
  const body = (
    <>
      <div className="sp-row">
        <span className="sp-icon"><Icon name="note" size={22} /></span>
        <span className="sp-col">
          <b id="sp-title">Finding chords for your songs</b>
          <span className="muted">{left} of {total} songs left · {timeLeft(finding)}</span>
        </span>
      </div>
      <div className="sp-bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-labelledby="sp-title"><i style={{ width: Math.max(4, percent) + '%' }} /></div>
      <p className="muted sp-text">{found > 0 && <><b>{found} found so far.</b> </>}The songs we find show up by themselves – you can keep playing.</p>
    </>
  )
  if (!sheet) return <section className="panel sp-card">{body}</section>
  return (
    <div className="sp-backdrop" onClick={onClose}>
      <div className="sp-sheet" role="dialog" aria-modal="true" aria-labelledby="sp-title" onClick={(e) => e.stopPropagation()}>
        <span className="sp-handle" aria-hidden="true" />
        {body}
        <button className="primary" autoFocus onClick={onClose}>Got it</button>
      </div>
    </div>
  )
}
