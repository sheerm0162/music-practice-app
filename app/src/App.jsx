// The "gate" (#167): login, sign-up, case study, demo start. The main app is a separate file (MainApp.jsx),
// downloaded only after login or "Try the demo" – the first open stays small.
import { useState, useMemo, useEffect, lazy, Suspense } from 'react'
import { loadData, clearDataCache } from './data.js'
import { setStoragePrefix } from './storage.js'
import { isDemo, startDemo, exitDemo, demoData, DEMO_PREFIX } from './demo.js'
import Login from './pages/Login.jsx'
import Intro from './pages/Intro.jsx'
import { isStandalone } from './pages/AddToHome.jsx'
import CaseStudy from './pages/CaseStudy.jsx'
import { supabase } from './supabase.js'
import { setSyncUser, cleanForUser, pullFromCloud, sendPending } from './sync.js'
import './App.css'

const MainAppFile = lazy(() => import('./MainApp.jsx'))
const LOADING = <div className="page"><p className="muted">Loading…</p></div>
const MainApp = (props) => <Suspense fallback={LOADING}><MainAppFile {...props} /></Suspense>

const PREVIEW_DATA = { personal: true, preview: true, defaultPlaylistText: null, chordData: { songs: [] }, songLinks: {}, guitarMarks: {} }

// The login saved on this device (used only when offline and it can't be renewed).
function savedSession() {
  try {
    return JSON.parse(localStorage.getItem('sb-kqsnwjtmtpkldgxmgzev-auth-token')) || null
  } catch {
    return null
  }
}

// (#254) The phone can reload the page while the friend reads the code email (or an in-app browser closes it):
// the sign-up came back to the intro slides. Now this tab remembers that the slides are done (the form: Login.jsx).
const JOIN_STEP = 'pyl:join-step'
const savedJoinStep = () => { try { return sessionStorage.getItem(JOIN_STEP) } catch { return null } }
const rememberJoinStep = (step) => { try { sessionStorage.setItem(JOIN_STEP, step) } catch { /* storage blocked */ } }

// Sign-up open? (the /join lock, #62) – opened for friends 2026-11-29 (#161)
const JOIN_OPEN = true

// The "gate": shows the Login page until you're logged in, then gets my data from the cloud, then the app.
function App() {
  const [session, setSession] = useState(undefined) // undefined = still checking
  // /join: 'intro' slides → 'form' (Add to Home Screen comes later, inside the app – #187). In the home-screen app: the form at once.
  const [joinStep, setJoinStep] = useState(() => (isStandalone() || savedJoinStep() === 'form' ? 'form' : 'intro'))
  const [ready, setReady] = useState(false) // cloud data copied to this device?
  const [data, setData] = useState(null) // song data – loaded only after login (#45)
  const [dataError, setDataError] = useState(false)
  // Demo mode (#46): no login, sample songs, saved under "demo:..." on this device only.
  const [demo, setDemo] = useState(() => {
    // /demo (#165): a direct link to the demo for the CV / GitHub – no login screen, even if someone is logged in here
    if (window.location.pathname === '/demo') {
      if (!isDemo()) startDemo()
      window.history.replaceState(null, '', '/')
    }
    // (#252) The invite link (/join) always shows the sign-up: a friend who tried the demo yesterday got the demo again
    // instead of the sign-up page (the demo is remembered on the device). Back on the last intro slide (Intro.jsx).
    else if (window.location.pathname.replace(/\/$/, '') === '/join' && isDemo()) exitDemo()
    const on = isDemo()
    setStoragePrefix(on ? DEMO_PREFIX : '')
    return on
  })
  const [preview] = useState(() => {
    if (!import.meta.env.DEV || isDemo() || !window.location.pathname.startsWith('/welcome')) return false
    if (window.location.search === '?new') {
      for (const key of Object.keys(localStorage)) if (key.startsWith('try:')) localStorage.removeItem(key)
      window.history.replaceState(null, '', '/welcome')
    }
    setStoragePrefix('try:')
    return true
  })
  const sample = useMemo(() => (demo ? demoData() : null), [demo])
  function tryDemo() {
    startDemo()
    setStoragePrefix(DEMO_PREFIX)
    setDemo(true)
    window.scrollTo(0, 0)
  }
  function leaveDemo() {
    exitDemo()
    setStoragePrefix('')
    setDemo(false)
  }
  // (#252) "Create my account" in the demo banner: leave the demo → straight to the sign-up form
  function joinFromDemo() {
    window.history.replaceState(null, '', '/join')
    rememberJoinStep('form')
    setJoinStep('form')
    leaveDemo()
    window.scrollTo(0, 0)
  }
  const userId = session?.user?.id

  useEffect(() => {
    // Already logged in on this device?
    // Offline (#48): the login can't be renewed without internet – keep using the saved one, don't log out.
    // (Offline: open right away with the saved login – renewing it would wait ~30 seconds and fail.)
    if (!navigator.onLine) setSession(savedSession())
    supabase.auth.getSession().then(({ data }) =>
      setSession((prev) => data.session || (navigator.onLine ? null : prev ?? savedSession()))
    )
    // Listen for log in / log out.
    const { data } = supabase.auth.onAuthStateChange((event, s) =>
      setSession((prev) => (s || event === 'SIGNED_OUT' || navigator.onLine ? s : prev))
    )
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    // Log out / another user: forget the last user's data on screen (#61)
    setReady(false)
    setData(null)
    setDataError(false)
    setSyncUser(userId || null)
    if (!userId) return
    if (cleanForUser(userId)) clearDataCache()
    let on = true
    // App opens: copy my cloud data to this device (or upload it the first time) + get the song data.
    pullFromCloud().finally(() => on && setReady(true))
    loadData().then((d) => on && setData(d), () => on && setDataError(true))

    // Back to the app (e.g. switched from another app on the phone) → get changes from other devices.
    const onVisible = () => {
      if (document.visibilityState === 'visible') pullFromCloud() // the screens update by themselves (onSynced)
    }
    // Internet is back → send what was saved offline.
    const onOnline = () => sendPending()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      on = false
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
    }
  }, [userId])

  // Public case study page (#47) – no login needed.
  if (window.location.pathname.replace(/\/$/, '') === '/case-study') {
    return <CaseStudy onDemo={() => { startDemo(); window.location.href = '/' }} />
  }
  if (demo) return <MainApp key="demo" email={null} data={sample} demo onExitDemo={leaveDemo} onJoin={JOIN_OPEN && !session ? joinFromDemo : null} />
  if (session === undefined) return <div className="page"><p className="muted">Loading…</p></div>
  if (!session) {
    // /join = the link for friends: the intro page first, then the sign-up form (#148). Sign-up only on my computer for now (#62).
    const onJoin = window.location.pathname.replace(/\/$/, '') === '/join'
    const next = (step) => { rememberJoinStep(step); setJoinStep(step); window.scrollTo(0, 0) }
    // Add to Home Screen is asked later, inside the app (#187) – first they see the app
    if (onJoin && joinStep === 'intro') return <Intro open={JOIN_OPEN} onStart={() => next('form')} onDemo={tryDemo} />
    return <Login onDemo={tryDemo} join={JOIN_OPEN && onJoin} canJoin={JOIN_OPEN} />
  }
  if (dataError && !data) {
    return (
      <div className="page">
        <p className="muted">Couldn't load the songs – check your internet connection.</p>
        <button className="link-btn" onClick={() => location.reload()}>Try again</button>
      </div>
    )
  }
  // My computer only: try the welcome setup without touching my account (/welcome, /welcome?new = start over)
  if (preview) return <MainApp key="preview" email={session.user.email} data={PREVIEW_DATA} />
  if (!ready || !data) return <div className="page"><p className="muted">Loading your data…</p></div>
  return <MainApp key={userId} email={session.user.email} data={data} />
}

export default App
