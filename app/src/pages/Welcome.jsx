import { useEffect, useState } from 'react'
import Choice from '../components/Choice.jsx'
import GoalDays from '../components/GoalDays.jsx'
import Hero from '../components/Hero.jsx'
import Icon from '../components/Icon.jsx'
import Mascot from '../components/Mascot.jsx'
import { Neck, Record, SmallGuitar } from '../components/Art.jsx'
import { parsePlaylist, playableSongs, toCsv, readPlaylistFile } from '../logic/songs.js'
import { demoData } from '../demo.js'
import { supabase } from '../supabase.js'

// Welcome setup for a new user (#106, #111). Every answer is saved right away, so you can leave and come back.
// step = which screen (saved in the account).
const EXPORTIFY = 'https://exportify.net/'
const TMM = 'https://www.tunemymusic.com/transfer'
const SCREENS = 6 // (#227) the 'Ready' screen left the setup (Sheer) – My Playlist shows the same stage card
const SYNC_MS = 12000 // time for the 3 "how it works" cards (#136)
const HOW = [
  { title: 'Your songs → your chords', text: 'We find the chords of the songs in your playlist and show which ones you can play now.' },
  { title: 'One chord at a time', text: 'We pick the next chord that opens the most songs for you – easy chords first.' },
  { title: 'A little every day', text: "Today's practice gives you a few minutes: a chord, a song, a quiz. Mark songs as you learn them." },
]

const LEVELS = [
  // Sheer (#132): New / Beginner / Not a beginner – the next screen lets you fix the exact chords
  { id: 'beginner', label: 'New to guitar', sub: 'Never played, or just started', chords: [] },
  { id: 'intermediate', label: 'Beginner', sub: 'I know a few chords', chords: ['Em', 'Am', 'C', 'G', 'D'] },
  { id: 'advanced', label: 'Not a beginner', sub: 'I play songs with many chords', chords: ['Em', 'Am', 'C', 'G', 'D', 'A', 'E', 'Dm', 'F', 'Bm'] },
]
const COMMON = ['Em', 'Am', 'C', 'G', 'D', 'E', 'A', 'Dm', 'F', 'Bm', 'A7', 'B7', 'C7', 'D7', 'E7', 'G7']

export default function Welcome(p) {
  const { step, setStep, check, onDone, onLogout } = p
  const go = (n) => {
    window.scrollTo(0, 0)
    if (n < SCREENS) setStep(n)
    else onDone()
  }
  const next = () => go(step + 1)
  const back = () => go(step - 1)
  return (
    <div className="page welcome">
      <div className="welcome-top">
        {step > 0 ? <button className="back" onClick={back}>← Back</button> : <button className="back" onClick={onLogout}>Log out</button>}
        <span className="welcome-bar" role="progressbar" aria-label="Setup" aria-valuemin={0} aria-valuemax={SCREENS} aria-valuenow={step + 1}>
          <span style={{ width: ((step + 1) / SCREENS) * 100 + '%' }} />
        </span>
        {step >= 2 && step <= 4 && <button className="back" onClick={next}>Not now</button>}
      </div>
      {step === 0 && <NameScreen name={p.name} setName={p.setName} next={next} />}
      {step === 1 && <SongsScreen songCount={p.songs.length} setPlaylistText={p.setPlaylistText} check={check} next={next} />}
      {step === 2 && <LevelScreen {...p} next={next} />}
      {step === 3 && <ChordsScreen {...p} next={next} />}
      {step === 4 && <GuitarScreen {...p} next={next} />}
      {step === 5 && <SyncScreen {...p} next={next} />}
    </div>
  )
}

function LevelScreen({ level, setLevel, setKnownChords, next }) {
  const pick = (l) => {
    if (l.id === level) return
    setLevel(l.id)
    setKnownChords(l.chords) // a first guess – changed on the next screen
  }
  return (
    <>
      <Hero tone="violet" kicker="Your level" title="How do you play?" sub="So we know where to start" art={<SmallGuitar height={84} />} />
      <div className="welcome-options" role="group" aria-label="Your level">
        {LEVELS.map((l) => (
          <button key={l.id} className={level === l.id ? 'welcome-option on' : 'welcome-option'} aria-pressed={level === l.id} onClick={() => pick(l)}>
            <b>{l.label}</b>
            <span>{l.sub}</span>
          </button>
        ))}
      </div>
      <button className="primary" disabled={!level} onClick={next}>Next</button>
    </>
  )
}

function ChordsScreen({ songs, knownChords, setKnownChords, next }) {
  // The easy chords + the most used ones in my songs. Picked once, so nothing moves while I tap.
  const [list] = useState(() => {
    const uses = new Map()
    for (const s of songs) for (const c of s.chords || []) uses.set(c, (uses.get(c) || 0) + 1)
    const more = [...uses.keys()].filter((c) => !COMMON.includes(c) && !c.includes('/ ') && !c.includes('/')).sort((a, b) => uses.get(b) - uses.get(a))
    return [...new Set([...COMMON, ...more.slice(0, 8), ...knownChords])]
  })
  const toggle = (c) => setKnownChords(knownChords.includes(c) ? knownChords.filter((x) => x !== c) : [...knownChords, c])
  const n = knownChords.length
  return (
    <>
      <Hero tone="chords" kicker="Your chords" title={n === 0 ? 'Which chords do you know?' : `${n} ${n === 1 ? 'chord' : 'chords'} I know`} sub="Tap the ones you can play" art={<Neck />} />
      <button className={n === 0 ? 'welcome-option on' : 'welcome-option'} aria-pressed={n === 0} onClick={() => setKnownChords([])}><b>None yet</b></button>
      <div className="chord-grid">
        {list.map((c) => (
          <button key={c} className={knownChords.includes(c) ? 'chord known' : 'chord'} aria-pressed={knownChords.includes(c)} onClick={() => toggle(c)}>{c}</button>
        ))}
      </div>
      <p className="muted small">You can add more later on the Chords page.</p>
      <button className="primary" onClick={next}>Next</button>
    </>
  )
}

const GUITARS = [
  { id: 'classical', label: 'Classical' },
  { id: 'acoustic', label: 'Acoustic' },
  { id: 'electric', label: 'Electric' },
  { id: null, label: 'Not sure' },
]
function GuitarScreen({ guitar, setGuitar, weekGoal, setWeekGoal, next }) {
  return (
    <>
      <Hero tone="orange" kicker="Your practice" title="Your guitar and your goal" art={<SmallGuitar height={84} />} />
      <section className="panel">
        <h3>My guitar</h3>
        <Choice options={GUITARS} value={guitar} onChange={setGuitar} />
      </section>
      <section className="panel">
        <h3>Practice days a week</h3>
        <GoalDays value={weekGoal} onChange={setWeekGoal} />
      </section>
      <button className="primary" onClick={next}>Next</button>
    </>
  )
}

// About 5 seconds. The check itself goes on in the app if it needs longer.
function SyncScreen({ songs, library, knownChords, check, next }) {
  const [part, setPart] = useState(0)
  useEffect(() => {
    const start = Date.now()
    const t = setInterval(() => {
      const now = Math.min(1, (Date.now() - start) / SYNC_MS)
      setPart(now)
      if (now === 1) {
        clearInterval(t)
        next()
      }
    }, 100)
    return () => clearInterval(t)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Two steps, so the numbers match the next screen (#122): songs with chords, then the ones I can play with my chords
  const withChords = songs.filter((s) => s.chords).length
  const can = playableSongs(library, knownChords).length
  const first = Math.min(1, part / 0.55)
  const second = Math.max(0, (part - 0.55) / 0.45)
  return (
    <div className="welcome-sync" role="status">
      <span className="spin"><Record size={150} /></span>
      <h2>Syncing your playlist…</h2>
      {/* (#191) Sheer's phone test: say up front that finding all the chords takes a while */}
      {!check?.failed && songs.length > songs.filter((s) => s.chords).length && (
        <p className="muted sync-note">Finding chords for all your songs takes a few minutes.</p>
      )}
      {check?.failed ? <p className="muted">We couldn't check the chords now. We'll try again when you're online.</p> : (
        <div className="sync-steps">
          <p className={first < 1 ? 'on' : 'done'}><b>{Math.round(withChords * first)}</b> of your {songs.length} songs have chords</p>
          <p className={second === 0 ? 'wait' : second < 1 ? 'on' : 'done'}><b>{Math.round(can * second)}</b> you can play with your chords</p>
        </div>
      )}
      {/* How the app works (#136) – one card every 4 seconds while we sync */}
      <div className="how-card" key={Math.min(2, Math.floor(part * 3))}>
        <span className="card-kicker">How it works · {Math.min(3, Math.floor(part * 3) + 1)} of 3</span>
        <b>{HOW[Math.min(2, Math.floor(part * 3))].title}</b>
        <p>{HOW[Math.min(2, Math.floor(part * 3))].text}</p>
      </div>
      <button className="link-btn" onClick={next}>Skip</button>
    </div>
  )
}

function NameScreen({ name, setName, next }) {
  function submit(e) {
    e.preventDefault()
    setName(name.trim())
    next()
  }
  return (
    <form className="welcome-form" onSubmit={submit}>
      <Hero tone="violet" kicker="Welcome" title="What should we call you?" sub="Your name or a nickname" art={<Mascot mood="happy" color="pink" size={84} />} />
      <input className="search" dir="auto" autoComplete="given-name" maxLength={30} placeholder="Name or nickname" aria-label="Name or nickname"
        value={name} onChange={(e) => setName(e.target.value)} />
      <button className="primary" disabled={!name.trim()}>Next</button>
    </form>
  )
}

// The setup asks for a playlist LINK (#126, #147):
//   • YouTube / YouTube Music → our server reads it with the official YouTube API (online + on my computer)
//   • Apple Music / Spotify → only on my computer (npm run dev): the TuneMyMusic script (personal use only)
//   • otherwise: a file – Spotify from Exportify (#230), Apple Music from TuneMyMusic
// (#264) on my computer, localStorage 'pyl:online-flow' = '1' shows the setup the way friends see it online
const SCRIPT_MODE = import.meta.env.DEV && localStorage.getItem('pyl:online-flow') !== '1'
const isYouTube = (l) => /^https?:\/\/([a-z]+\.)?(youtube\.com|youtu\.be)\//i.test(l.trim())

function SongsScreen({ songCount, setPlaylistText, check, next }) {
  const [error, setError] = useState('')
  const [link, setLink] = useState('')
  const [job, setJob] = useState(null) // { lines } while the script runs
  // Where is the playlist? (#149) youtube → paste the link · spotify / apple → TuneMyMusic file (on my computer: the script)
  const [source, setSource] = useState(null)
  // (#263) Apple Music: paste the playlist's share link (the first 300 songs come from its public page);
  // "More than 300 songs?" or a failed read → the file flow (the only way before #263). Spotify stays on the file flow.
  const [appleFile, setAppleFile] = useState(false)
  const [capped, setCapped] = useState(false) // the link gave exactly the page's limit → offer the file for the rest
  const appleByLink = source === 'apple' && !SCRIPT_MODE
  const useFile = (source === 'spotify' || (source === 'apple' && appleFile)) && !SCRIPT_MODE
  const appName = { youtube: 'YouTube Music', spotify: 'Spotify', apple: 'Apple Music' }[source]

  function takeCsv(text) {
    if (parsePlaylist(text).length === 0) throw new Error('empty')
    setError('')
    setPlaylistText(text) // the chord check starts by itself, in the background
  }

  async function getSongs(e) {
    e.preventDefault()
    setError('')
    if (isYouTube(link)) return getYouTube()
    if (appleByLink) return getApple()
    if (!SCRIPT_MODE) return setError('This is not a YouTube Music link. Check the link, or go back and pick your app.')
    const res = await fetch('/api/tmm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: link }) }).catch(() => null)
    const out = res ? await res.json().catch(() => ({})) : { error: "Couldn't reach the app on this computer." }
    if (!res?.ok) return setError(out.error || 'Something went wrong.')
    setJob({ lines: [] })
    // Ask for progress every 2 seconds until the file arrives
    const timer = setInterval(async () => {
      const s = await fetch('/api/tmm').then((r) => r.json()).catch(() => null)
      if (!s) return
      if (s.idle) { // the local server restarted in the middle
        clearInterval(timer)
        setJob(null)
        return setError('Something restarted on this computer. Tap "Get my songs" again.')
      }
      setJob({ lines: s.lines || [] })
      if (!s.done) return
      clearInterval(timer)
      setJob(null)
      if (s.error || !s.csv) return setError(s.error || 'No songs came back.')
      try {
        takeCsv(s.csv)
      } catch {
        setError("The playlist came back empty. Check the link and try again.")
      }
    }, 2000)
  }
  // YouTube / YouTube Music playlist → our server (api/youtube-playlist.js) → the song list
  async function getYouTube() {
    setJob({ lines: [], youtube: true })
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const res = await fetch('/api/youtube-playlist', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ url: link.trim() }) }).catch(() => null)
    const out = res ? await res.json().catch(() => ({})) : { error: "Couldn't reach the app's server. Check the internet and try again." }
    setJob(null)
    if (!res?.ok || !out.csv) return setError(out.error || 'Something went wrong. Try again.')
    try {
      takeCsv(out.csv)
    } catch {
      setError('The playlist came back empty. Check the link and try again.')
    }
  }
  // (#263) Apple Music share link → our server (api/apple-playlist.js) reads the playlist's public page once
  async function getApple() {
    setJob({ lines: [], apple: true })
    const token = (await supabase.auth.getSession()).data.session?.access_token
    const res = await fetch('/api/apple-playlist', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ url: link.trim() }) }).catch(() => null)
    const out = res ? await res.json().catch(() => ({})) : { error: "Couldn't reach the app's server. Check the internet and try again." }
    setJob(null)
    if (!res?.ok || !out.csv) {
      if (out.fallback || (res && res.status >= 500)) setAppleFile(true) // nobody gets stuck: the file steps show right away
      return setError(out.error || "We couldn't read this link. Use a file instead.")
    }
    try {
      takeCsv(out.csv)
      setCapped(!!out.capped)
    } catch {
      setError('The playlist came back empty. Check the link and try again.')
    }
  }
  const fileSteps = (
    <>
      {/* (#190) each step's text in one <span> – the li is a flex row, so loose words became columns on the phone */}
      {/* (#230) Spotify → Exportify (Sheer: TuneMyMusic didn't work well with Spotify); Apple Music stays on TuneMyMusic */}
      {source === 'spotify' ? (
        <ol className="tmm-steps">
          <li><span><b>In <a href={EXPORTIFY} target="_blank" rel="noopener noreferrer">Exportify</a>:</b> log in with Spotify</span></li>
          <li><span>Find your playlist → tap <b>Export</b> (a .csv file downloads)</span></li>
          <li><span><b>Back here:</b> tap <b>Choose the playlist file</b> (on iPhone it's in <b>Files → Downloads</b>)</span></li>
        </ol>
      ) : (
        <ol className="tmm-steps">
          <li><span><b>In {appName}:</b> your playlist → Share → <b>Copy link</b></span></li>
          <li><span><b>In <a href={TMM} target="_blank" rel="noopener noreferrer">TuneMyMusic</a>:</b> paste the link → choose <b>Export to file</b> → <b>CSV</b></span></li>
          <li><span><b>Back here:</b> tap <b>Choose the playlist file</b> (on iPhone it's in <b>Files → Downloads</b>)</span></li>
        </ol>
      )}
      <a className="primary tmm-open" href={source === 'spotify' ? EXPORTIFY : TMM} target="_blank" rel="noopener noreferrer">Open {source === 'spotify' ? 'Exportify' : 'TuneMyMusic'} <Icon name="out" size={16} /></a>
      {/* (#217) it opens in a new tab – on iPhone Safari jumps to that tab, so it looked like the app was gone */}
      <p className="muted small">It opens in a new tab. After the file downloads, come back to this tab (Safari: the tabs button).</p>
    </>
  )
  // (#251) No playlist (a private "Liked music", a failed export, or none at all) was a dead end – the only button was
  // "Log out". Now: start with the demo's 31 well-known songs (all of them are in the shared library, so the normal
  // chord check finds them). Their own playlist can come later: Profile → Replace my playlist / Add another playlist.
  const [sampleStart, setSampleStart] = useState(false)
  function startWithSamples() {
    setError('')
    setSampleStart(true)
    setPlaylistText(toCsv(parsePlaylist(demoData().defaultPlaylistText)))
  }
  function handleFile(event) {
    const file = event.target.files[0]
    if (!file) return
    readPlaylistFile(file).then((text) => {
      try {
        takeCsv(text)
      } catch {
        setError(`This file doesn't look like a playlist. Choose the .csv file from ${source === 'spotify' ? 'Exportify' : 'TuneMyMusic'}.`)
      }
    }, () => setError("Couldn't read the file. Please try again."))
    event.target.value = '' // so the same file can be picked again
  }
  return (
    <>
      <Hero tone="music" kicker="Your songs" title={songCount ? `${songCount} songs added` : 'Add your playlist'} dir="auto"
        sub={songCount ? 'We look for their chords while you continue' : !source ? 'Where is your playlist?' : `From ${appName}`} percent={songCount && check?.percent !== undefined ? check.percent : undefined} art={<Record />} />
      {songCount ? (
        <>
          <p className="muted" role="status">
            {!check ? 'We checked your songs' : check.failed ? "We couldn't check the chords now. We'll try again when you're online." : check.percent < 100 ? `Checking songs ${check.percent}%` : `${check.ready} songs have chords`}
          </p>
          <button className="primary" onClick={next}>Next</button>
        </>
      ) : job?.youtube || job?.apple ? (
        <div className="link-progress" role="status"><p><b>Getting your songs from {job.apple ? 'Apple Music' : 'YouTube'}…</b> A few seconds.</p></div>
      ) : job ? (
        <div className="link-progress" role="status">
          <p><b>Getting your songs…</b> A browser window opens by itself – no need to touch it. This takes a few minutes.</p>
          <ul>{['Opening TuneMyMusic', ...job.lines.map((l) => l.replace(/^[✓…✋]\s*/, ''))].slice(-4).map((l, i) => <li key={i}>{l}</li>)}</ul>
        </div>
      ) : !source ? (
        <div className="source-pick">
          {[['youtube', 'YouTube Music'], ['spotify', 'Spotify'], ['apple', 'Apple Music']].map(([id, name]) => (
            <button key={id} className={'source-btn ' + id} onClick={() => { setSource(id); setError(''); setLink('') }}>
              <span className="source-dot" aria-hidden="true" /> {name}
            </button>
          ))}
        </div>
      ) : !useFile ? (
        <form className="link-form" onSubmit={getSongs}>
          {/* (#264) the same tidy order for every music app: numbered steps → the link box → one main button */}
          <ol className="tmm-steps">
            <li><span><b>In {appName}:</b> open your playlist → {source === 'apple' ? <><b>⋯</b> → <b>Share Playlist</b> → <b>Copy Link</b></> : <><b>Share</b> → <b>Copy link</b></>}</span></li>
            <li><span><b>Here:</b> paste the link and tap <b>Get my songs</b></span></li>
          </ol>
          <input className="search" type="url" inputMode="url" autoCapitalize="off" autoCorrect="off"
            placeholder={source === 'youtube' ? 'https://music.youtube.com/playlist?list=…' : source === 'spotify' ? 'https://open.spotify.com/playlist/…' : 'https://music.apple.com/…'}
            aria-label="Playlist link" value={link} onChange={(e) => setLink(e.target.value)} />
          <button className="primary" disabled={!link.trim()}>Get my songs</button>
          {source === 'youtube' && <p className="muted small">The playlist must be Public or Unlisted.</p>}
        </form>
      ) : (
        <>
          {fileSteps}
        </>
      )}
      {useFile && !job && !songCount && (
        <label className="import-btn welcome-pick">
          <span className="import-label"><Icon name="plus" /> Choose the playlist file</span>
          <input type="file" accept=".csv,.txt" onChange={handleFile} className="sr-only" />
        </label>
      )}
      {error && !songCount && <p className="error" role="alert">{error}</p>}
      {/* (#264) every "other way" in ONE quiet list under the main action (they were 3–4 loose buttons of different widths) */}
      {!songCount && !job && (
        <div className="setup-more">
          <p className="setup-more-title">Other options</p>
          {appleByLink && !appleFile && <button type="button" onClick={() => { setAppleFile(true); setError('') }}><span>More than 300 songs? Use a file instead</span><Icon name="right" size={16} /></button>}
          {appleFile && <button type="button" onClick={() => { setAppleFile(false); setError('') }}><span>Paste a link instead (up to 300 songs)</span><Icon name="right" size={16} /></button>}
          {source && <button type="button" onClick={() => { setSource(null); setAppleFile(false); setError('') }}><span>Use another music app</span><Icon name="right" size={16} /></button>}
          <button type="button" onClick={startWithSamples}><span>No playlist yet? Start with 31 well-known songs</span><Icon name="right" size={16} /></button>
        </div>
      )}
      {songCount > 0 && sampleStart && <p className="muted small">You can add your own playlist later, in Profile.</p>}
      {songCount > 0 && appleFile && !job && fileSteps}
      {songCount > 0 && capped && !appleFile && !job && <p className="muted small">We got the first 300 songs of your playlist.</p>}
      {songCount > 0 && !useFile && !job && (
        <div className="setup-more">
          <p className="setup-more-title">Other options</p>
          {capped && <button type="button" onClick={() => setAppleFile(true)}><span>More than 300 songs? Add them all with a file</span><Icon name="right" size={16} /></button>}
          <button type="button" onClick={() => { setPlaylistText(''); setLink(''); setSource(null); setSampleStart(false); setAppleFile(false); setCapped(false) }}><span>{sampleStart ? 'Use my own playlist' : 'Use another playlist'}</span><Icon name="right" size={16} /></button>
        </div>
      )}
      {useFile && !job && songCount > 0 && (
        <label className="import-btn">
          <span className="import-label"><Icon name="refresh" /> Choose another file</span>
          <input type="file" accept=".csv,.txt" onChange={handleFile} className="sr-only" />
        </label>
      )}
      {error && songCount > 0 && <p className="error" role="alert">{error}</p>}
      <p className="muted small">Only you see your playlist in the app.</p>
    </>
  )
}
