import { useState } from 'react'
import Mascot from '../components/Mascot.jsx'

// Before sign-up on a phone (#161): add the app to the Home Screen first. On iPhone the home-screen app has its own
// storage, separate from Safari – signing up in Safari means logging in AGAIN in the home-screen app.
// The phone type is guessed from the browser and can be switched. "Skip" = sign up here in the browser.
export const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
export const guessPhone = () => {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone'
  if (/Android/.test(ua)) return 'android'
  return null // a computer – no Home Screen step
}

const STEPS = {
  iphone: [
    <>Tap <b>Share</b> <span className="a2h-icon" aria-hidden="true">⬆︎</span> at the bottom of Safari.</>,
    <>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</>,
    <>Close Safari and open <b>Play Your List</b> from your Home Screen.</>,
  ],
  android: [
    <>Tap the menu <b>⋮</b> at the top right of Chrome.</>,
    <>Tap <b>Add to Home screen</b> (or <b>Install app</b>), then <b>Add</b>.</>,
    <>Open <b>Play Your List</b> from your Home Screen.</>,
  ],
}

export default function AddToHome({ onSkip }) {
  const [phone, setPhone] = useState(guessPhone() || 'iphone')
  return (
    <div className="page a2h">
      <header className="hero hero-violet a2h-hero">
        <Mascot mood="happy" color="pink" size={84} />
        <span className="card-kicker">One step before you start</span>
        <h2>Add the app to your Home Screen</h2>
        <p>It opens like a real app, full screen – and you log in only once.</p>
      </header>

      <div className="a2h-pick" role="group" aria-label="Your phone">
        <span className="muted small">Your phone:</span>
        <button className={phone === 'iphone' ? 'on' : ''} onClick={() => setPhone('iphone')}>iPhone</button>
        <button className={phone === 'android' ? 'on' : ''} onClick={() => setPhone('android')}>Android</button>
      </div>

      <ol className="tmm-steps">
        {STEPS[phone].map((s, i) => <li key={phone + i}><span>{s}</span></li>)}
      </ol>
      <p className="muted small">In the app, tap <b>New here? Create an account</b>.</p>

      <button className="link-btn" onClick={onSkip}>Skip – sign up here in the browser</button>
    </div>
  )
}
