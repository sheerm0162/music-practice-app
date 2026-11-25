import Mascot from '../components/Mascot.jsx'
import { useState } from 'react'
import { supabase } from '../supabase.js'

// Login page (decision #22): email → we email you a code → type the code here.
// The code is typed INSIDE the app, so it works in the iPhone home-screen app too.
// join = the sign-up page (/join, #62): the same form, but a new email creates an account.
export default function Login({ onDemo, join = false }) {
  const [name, setName] = useState('') // first name, only when signing up (#98)
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState('email') // 'email' → 'code'
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function sendCode(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    // Login page: only existing users. /join: a new email gets an account.
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: join ? { shouldCreateUser: true, data: { first_name: name.trim() } } : { shouldCreateUser: false },
    })
    setBusy(false)
    if (error) setError(friendly(error.message, join))
    else setStep('code')
  }

  async function checkCode(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (error) setError(friendly(error.message, join))
    // On success the app notices the login by itself and opens.
  }

  return (
    <div className="page login">
      <header className="hero hero-violet login-hero">
        <Mascot mood="happy" color="pink" size={96} />
        <h1>Guitar Practice</h1>
        <span className="streak-sub">Play the songs you love, one chord at a time</span>
      </header>

      {step === 'email' ? (
        <form className="login-form" onSubmit={sendCode}>
          <p className="muted">
            {join ? "Create your account: enter your first name and email, and we'll send you a code. No password needed." : "Log in with your email. We'll send you a code."}
          </p>
          {join && (
            <input className="search" autoComplete="given-name" maxLength={30} placeholder="First name" aria-label="First name"
              value={name} onChange={(e) => setName(e.target.value)} required />
          )}
          <input
            className="search"
            type="email"
            autoComplete="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button className="primary" disabled={busy || !email.trim() || (join && !name.trim())}>
            {busy ? 'Sending…' : 'Send me a code'}
          </button>
          {join && (
            <p className="muted small">
              We save your first name, your email, your playlist and your progress, so you can use the app on every device. Only you see them in the app.
              The person who runs the app can access the database.
            </p>
          )}
          {join && <a href="/">Already have an account? Log in</a>}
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
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            required
          />
          <button className="primary" disabled={busy || code.length < 6}>
            {busy ? 'Checking…' : join ? 'Create my account' : 'Log in'}
          </button>
          <button type="button" className="link-btn" onClick={() => { setStep('email'); setCode(''); setError('') }}>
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
  return message
}
