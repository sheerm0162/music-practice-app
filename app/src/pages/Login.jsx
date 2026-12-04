import Mascot from '../components/Mascot.jsx'
import { useState } from 'react'
import { supabase } from '../supabase.js'

// Login page (decision #22): email → we email you a code → type the code here.
// The code is typed INSIDE the app, so it works in the iPhone home-screen app too.
// join = the sign-up page (/join, #62): the same form, but a new email creates an account.
// (#254) The phone can reload the page while you read the code email – the form came back empty and asked for a new
// code. Now the email and the "type your code" step are remembered on this device for an hour (a code lives an hour).
const SAVED = 'pyl:login-wait'
const HOUR = 60 * 60 * 1000
function savedWait() {
  try {
    const w = JSON.parse(localStorage.getItem(SAVED) || 'null')
    return w && w.email && Date.now() - w.at < HOUR ? w : null
  } catch {
    return null
  }
}
function saveWait(email) {
  try {
    if (email) localStorage.setItem(SAVED, JSON.stringify({ email, at: Date.now() }))
    else localStorage.removeItem(SAVED)
  } catch {
    /* storage blocked */
  }
}

export default function Login({ onDemo, join = false, canJoin = false }) {
  const [email, setEmail] = useState(() => savedWait()?.email || '')
  const [code, setCode] = useState('')
  const [step, setStep] = useState(() => (savedWait() ? 'code' : 'email')) // 'email' → 'code'
  const [sentAgain, setSentAgain] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function sendCode(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    // Login page: only existing users. /join: a new email gets an account.
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: join }, // the name is asked in the welcome setup (#106)
    })
    setBusy(false)
    if (error) setError(friendly(error.message, join))
    else { saveWait(email.trim()); setStep('code') }
  }
  // (#254) the email is late → a new code, without typing the address again
  async function sendAgain() {
    setBusy(true)
    setError('')
    setSentAgain(false)
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: join } })
    setBusy(false)
    if (error) setError(friendly(error.message, join))
    else { saveWait(email.trim()); setCode(''); setSentAgain(true) }
  }

  async function checkCode(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setError(friendly(error.message, join))
    else saveWait(null)
    // On success the app notices the login by itself and opens.
  }

  return (
    <div className="page login">
      <header className="hero hero-violet login-hero">
        <Mascot mood="happy" color="pink" size={96} />
        <h1>Play Your List</h1>
        <span className="streak-sub">Play the songs you love, one chord at a time</span>
      </header>

      {step === 'email' ? (
        <form className="login-form" onSubmit={sendCode}>
          <p className="muted">
            {join ? "Create your account: enter your email and we'll send you a code. No password needed." : "Log in with your email. We'll send you a code."}
          </p>
          <input
            className="search"
            type="email"
            autoComplete="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button className="primary" disabled={busy || !email.trim()}>
            {busy ? 'Sending…' : 'Send me a code'}
          </button>
          {join && (
            <p className="muted small">
              We save your name or nickname, your email, your playlist and your progress, so you can use the app on every device. Only you see them in the app. If you report a bug, we also get your text, screenshot, device type and errors.
              The person who runs the app can access the database.
            </p>
          )}
          {join && <a href="/">Already have an account? Log in</a>}
          {!join && canJoin && <a href="/join">New here? Create an account</a>}
        </form>
      ) : (
        <form className="login-form" onSubmit={checkCode}>
          <p className="muted">
            We sent a code to <b>{email}</b>. Check your inbox (and spam).
          </p>
          <input
            className="search code-input"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="The code from the email"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            required
          />
          <button className="primary" disabled={busy || code.length < 6}>
            {busy ? 'Checking…' : join ? 'Create my account' : 'Log in'}
          </button>
          <button type="button" className="link-btn" disabled={busy} onClick={sendAgain}>
            {sentAgain ? 'Sent! Check your inbox' : "Didn't get it? Send a new code"}
          </button>
          <button type="button" className="link-btn" onClick={() => { saveWait(null); setStep('email'); setCode(''); setError(''); setSentAgain(false) }}>
            ← Use another email
          </button>
        </form>
      )}

      {error && <p className="error">{error}</p>}

      <div className="demo-box">
        <p className="muted">No account? Try the app with 31 sample songs.</p>
        <button type="button" className="primary demo-btn" onClick={onDemo}>Try the demo</button>
      </div>
    </div>
  )
}

// Supabase's error messages → simple words.
function friendly(message, join) {
  const m = message.toLowerCase()
  if (m.includes('signups not allowed')) return join ? 'Sign-up is closed right now.' : "This email doesn't have an account."
  if (m.includes('not found')) return "This email doesn't have an account."
  if (m.includes('expired') || m.includes('invalid')) return 'Wrong or old code. Try again or send a new one.'
  if (m.includes('rate') || m.includes('security purposes')) return 'Too many tries. Wait a minute and try again.'
  if (m.includes('failed to fetch') || m.includes('load failed') || m.includes('network')) return "Couldn't connect. Check your internet and try again."
  return message
}
