import { useEffect, useState } from 'react'
import { confetti } from '../celebrate.js'

// (#202) New points: a short message at the bottom with my level bar filling up (Sheer picked "B").
// toast = { plus, text, from, pts } – from = the bar's percent before, pts = myPoints() after
export function PointsToast({ toast, onDone }) {
  const [fill, setFill] = useState(toast.from)
  useEffect(() => {
    const go = requestAnimationFrame(() => setFill(toast.pts.percent)) // the bar moves from before → after
    const hide = setTimeout(onDone, 3200)
    return () => { cancelAnimationFrame(go); clearTimeout(hide) }
  }, [toast]) // eslint-disable-line react-hooks/exhaustive-deps
  const { pts } = toast
  return (
    <div className="points-toast" role="status" onClick={onDone}>
      <div className="pt-row"><b className="pt-plus">+{toast.plus} points</b><span className="pt-why">{toast.text}</span></div>
      <span className="pt-bar"><i style={{ width: Math.max(3, fill) + '%' }} /></span>
      <div className="pt-row pt-small"><span>{pts.name}</span><span>{pts.nextName ? `${pts.toNext} to ${pts.nextName}` : 'Top level!'}</span></div>
    </div>
  )
}

// (#202) A new level: the whole screen celebrates (Sheer picked "1", with fewer words)
export function LevelUp({ pts, onClose }) {
  useEffect(() => { confetti(160) }, [])
  return (
    <div className="level-up" role="dialog" aria-modal="true" aria-labelledby="lu-name">
      <span className="lu-kicker">Level up!</span>
      <svg className="lu-badge" viewBox="0 0 120 120" width="132" height="132" aria-hidden="true">
        <circle cx="60" cy="60" r="56" fill="#17122b" />
        <circle cx="60" cy="60" r="47" fill="none" stroke="#e9cf95" strokeWidth="2" />
        <text x="60" y="62" textAnchor="middle" fontSize="40" fontWeight="900" fill="#ffd75e">{pts.level}</text>
        <text x="60" y="84" textAnchor="middle" fontSize="11" fontWeight="800" fill="#e9cf95" letterSpacing="1.5">LEVEL</text>
      </svg>
      <h2 id="lu-name">{pts.name}</h2>
      {pts.nextName && <p>Next: {pts.nextName} at {pts.nextAt.toLocaleString('en')}</p>}
      <button className="lu-btn" autoFocus onClick={onClose}>Keep playing</button>
    </div>
  )
}
