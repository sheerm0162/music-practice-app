import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'

// (#200) How far the online chord search is: a bar + the time left. Two looks:
// sheet = slides up from the bottom (after importing / tapping "searching…") · card = a panel (Profile).
// finding = { total, left, found, start } from MainApp.findMissing
export function timeLeft({ total, left, start }) {
  const done = total - left
  // ~10 s a song until a few songs are done, then the real speed of this search
  const ms = done >= 3 ? ((Date.now() - start) / done) * left : left * 10000
  const min = Math.round(ms / 60000)
  return min < 1 ? 'less than a minute' : min === 1 ? 'about 1 min' : min < 60 ? `about ${min} min` : 'about an hour'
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
          <b id="sp-title">Finding all the chords for your songs</b>
          <span className="muted">{left} of {total} songs left · {timeLeft(finding)}</span>
        </span>
      </div>
      <div className="sp-bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-labelledby="sp-title"><i style={{ width: Math.max(4, percent) + '%' }} /></div>
      <p className="muted sp-text">{found > 0 && <><b>{found} found so far.</b> </>}All the songs will show up by themselves – you can keep playing.</p>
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
