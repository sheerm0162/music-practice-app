import { useState } from 'react'
import Mascot from '../components/Mascot.jsx'

// "Save it like an app" (#187, was a step before sign-up in #161): shown inside the app once the user has seen it –
// after the first practice step or 3 minutes, on a phone, in the browser. On iPhone the home-screen app has its own
// storage, separate from Safari → they log in once more there; songs and progress are in their account.
// The phone type is guessed from the browser and can be switched.
export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
export const guessPhone = () => {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone'
  if (/Android/.test(ua)) return 'android'
  return null // a computer – no Home Screen step
}

// Ask at most twice, 3 days apart ("Maybe later")
const KEY = 'pyl:save-app'
const DAY = 24 * 3600 * 1000
export function shouldAskSave() {
  if (!guessPhone() || isStandalone()) return false
  try {
    const seen = JSON.parse(localStorage.getItem(KEY) || '{"times":0}')
    return seen.times < 2 && (!seen.at || Date.now() - seen.at > 3 * DAY)
  } catch {
    return false
  }
}
export function markAskedSave(done) {
  try {
    const seen = JSON.parse(localStorage.getItem(KEY) || '{"times":0}')
    localStorage.setItem(KEY, JSON.stringify({ times: done ? 2 : seen.times + 1, at: Date.now() }))
  } catch {
    /* storage blocked */
  }
}

const STEPS = {
  iphone: [
    <>Tap the <b>•••</b> at the bottom right of Safari, then <b>Share</b> <span className="a2h-icon" aria-hidden="true">⬆︎</span>. (Older iPhones: <b>Share</b> is right at the bottom.)</>,
    <>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</>,
    <>Open <b>Play Your List</b> from your Home Screen and log in with your email.</>,
  ],
  android: [
    <>Tap the menu <b>⋮</b> at the top right of Chrome.</>,
    <>Tap <b>Add to Home screen</b> (or <b>Install app</b>), then <b>Add</b>.</>,
    <>Open <b>Play Your List</b> from your Home Screen.</>,
  ],
}

export default function AddToHome({ onClose }) {
  const [phone, setPhone] = useState(guessPhone() || 'iphone')
  // (#217) a bottom card over the page (was a full page – Sheer: "it shouldn't cover all the page"). Tap outside = Maybe later.
  return (
    <div className="sp-backdrop a2h-backdrop" onClick={() => onClose(false)}>
      <div className="sp-sheet a2h" role="dialog" aria-modal="true" aria-labelledby="a2h-title" onClick={(e) => e.stopPropagation()}>
        <span className="sp-handle" aria-hidden="true" />
        <div className="a2h-head">
          <Mascot mood="happy" color="pink" size={52} />
          <div className="sp-col">
            <span className="a2h-kicker">Save it like an app</span>
            <b id="a2h-title">Keep your progress one tap away</b>
          </div>
        </div>

        <div className="a2h-pick" role="group" aria-label="Your phone">
          <button className={phone === 'iphone' ? 'on' : ''} aria-pressed={phone === 'iphone'} onClick={() => setPhone('iphone')}>iPhone</button>
          <button className={phone === 'android' ? 'on' : ''} aria-pressed={phone === 'android'} onClick={() => setPhone('android')}>Android</button>
        </div>

        <ol className="a2h-steps">
          {STEPS[phone].map((s, i) => <li key={phone + i}><span>{s}</span></li>)}
        </ol>

        <div className="a2h-actions">
          <button className="link-btn" onClick={() => onClose(false)}>Maybe later</button>
          <button className="primary" onClick={() => onClose(true)}>Done</button>
        </div>
      </div>
    </div>
  )
}
