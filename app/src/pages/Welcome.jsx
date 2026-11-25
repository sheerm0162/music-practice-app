import { useState } from 'react'
import Hero from '../components/Hero.jsx'
import Icon from '../components/Icon.jsx'
import Mascot from '../components/Mascot.jsx'
import { Record } from '../components/Art.jsx'
import { parsePlaylist } from '../logic/songs.js'

// Welcome setup for a new user (#106). Every answer is saved right away, so you can leave and come back.
// step = which screen (saved in the account). Building step by step: screens 1–2 are ready.
const SCREENS = 2

export default function Welcome({ step, setStep, name, setName, songCount, setPlaylistText, check, onDone, onLogout }) {
  const next = () => {
    window.scrollTo(0, 0)
    if (step + 1 < SCREENS) setStep(step + 1)
    else onDone()
  }
  return (
    <div className="page welcome">
      <div className="welcome-top">
        {step > 0 ? <button className="back" onClick={() => setStep(step - 1)}>← Back</button> : <button className="back" onClick={onLogout}>Log out</button>}
        <span className="welcome-bar" role="progressbar" aria-label="Setup" aria-valuemin={0} aria-valuemax={SCREENS} aria-valuenow={step + 1}>
          <span style={{ width: ((step + 1) / SCREENS) * 100 + '%' }} />
        </span>
      </div>
      {step === 0 ? <NameScreen name={name} setName={setName} next={next} /> : <SongsScreen songCount={songCount} setPlaylistText={setPlaylistText} check={check} next={next} />}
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

function SongsScreen({ songCount, setPlaylistText, check, next }) {
  const [error, setError] = useState('')
  function handleFile(event) {
    const file = event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        if (parsePlaylist(reader.result).length === 0) throw new Error('empty')
        setError('')
        setPlaylistText(reader.result) // the chord check starts by itself, in the background
      } catch {
        setError("This file doesn't look like a playlist. Choose the .csv file from TuneMyMusic.")
      }
    }
    reader.onerror = () => setError("Couldn't read the file. Please try again.")
    reader.readAsText(file)
    event.target.value = '' // so the same file can be picked again
  }
  return (
    <>
      <Hero tone="music" kicker="Your songs" title={songCount ? `${songCount} songs added` : 'Add your playlist'} dir="auto"
        sub={songCount ? 'We look for their chords while you continue' : 'From Apple Music or Spotify'} percent={songCount && check?.percent !== undefined ? check.percent : undefined} art={<Record />} />
      {songCount ? (
        <>
          <p className="muted" role="status">
            {!check ? 'We checked your songs' : check.failed ? "We couldn't check the chords now. We'll try again when you're online." : check.percent < 100 ? `Checking songs ${check.percent}%` : `${check.ready} songs have chords`}
          </p>
          <button className="primary" onClick={next}>Next</button>
        </>
      ) : (
        <ol className="welcome-steps">
          <li>In your music app: share your playlist and copy its link</li>
          <li>Open <a href="https://www.tunemymusic.com" target="_blank" rel="noreferrer">TuneMyMusic</a>, choose your music app and paste the link</li>
          <li>Choose “Export to file” → CSV</li>
          <li>Come back here and pick the file. We'll wait on this screen</li>
        </ol>
      )}
      <label className={songCount ? 'import-btn' : 'import-btn welcome-pick'}>
        <span className="import-label"><Icon name={songCount ? 'refresh' : 'plus'} /> {songCount ? 'Choose another file' : 'Choose the playlist file'}</span>
        <input type="file" accept=".csv,.txt" onChange={handleFile} className="sr-only" />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted small">Only you see your playlist in the app.</p>
    </>
  )
}
