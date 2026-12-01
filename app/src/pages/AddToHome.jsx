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
  return (
    <div className="a2h-overlay" role="dialog" aria-modal="true" aria-labelledby="a2h-title">
      <div className="page a2h">
        <header className="hero hero-violet a2h-hero">
          <Mascot mood="happy" color="pink" size={84} />
          <span className="card-kicker">Save it like an app</span>
          <h2 id="a2h-title">Keep your progress one tap away</h2>
          <p>Add Play Your List to your Home Screen. It opens full screen, like a real app.</p>
        </header>

        <div className="a2h-pick" role="group" aria-label="Your phone">
          <span className="muted small">Your phone:</span>
          <button className={phone === 'iphone' ? 'on' : ''} onClick={() => setPhone('iphone')}>iPhone</button>
          <button className={phone === 'android' ? 'on' : ''} onClick={() => setPhone('android')}>Android</button>
        </div>

        <ol className="tmm-steps">
          {STEPS[phone].map((s, i) => <li key={phone + i}><span>{s}</span></li>)}
        </ol>
        <p className="muted small">Your songs and progress are saved to your account, so nothing is lost.</p>

        <button className="primary" onClick={() => onClose(true)}>Done</button>
        <button className="link-btn" onClick={() => onClose(false)}>Maybe later</button>
      </div>
    </div>
  )
}
