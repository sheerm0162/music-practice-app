import Icon from '../components/Icon.jsx'
import { STAGES, stageOf, withStage } from '../logic/songbook.js'
import { learned } from '../celebrate.js'
import { useEffect, useState } from 'react'
import { missingChords, songKey, chordSiteLink } from '../logic/songs.js'
import ChordDiagram from '../components/ChordDiagram.jsx'
import { bestCapo } from '../logic/capo.js'
import { useCapoSetting, useGuitarSetting } from '../settings.js'
import { canFrame, isHebrewPage } from '../logic/frame.js'
import { recommendedGuitar, guitarMark, guessGuitar } from '../logic/guitar.js'

// Recommended guitar (v0.5, #39): the mark, a short why, and buttons to change it. Never hides the song.
function GuitarBox({ song, songKeyText }) {
  const { guitar, overrides, setOverrides } = useGuitarSetting()
  const [open, setOpen] = useState(false)
  const rec = recommendedGuitar(song, songKeyText, overrides)
  const guess = guessGuitar(song)
  const current = overrides[songKeyText] || (guess && !guess.soft ? guess.type : 'any')

  function choose(type) {
    const next = { ...overrides }
    // Same as the app's (strong) guess → no need to save a choice
    if (type === (guess && !guess.soft ? guess.type : 'any')) delete next[songKeyText]
    else next[songKeyText] = type
    setOverrides(next)
    setOpen(false)
  }

  return (
    <div className="guitar-box">
      {rec ? (
        <>
          {rec.soft ? (
            <span className="muted">{guitarMark(rec.type, true)}</span>
          ) : (
            <><b>{guitarMark(rec.type)}</b> <span className="muted small">({rec.why})</span></>
          )}
          {!rec.soft && guitar && guitar !== rec.type && (
            <p className="muted small">Not your guitar ({guitar}) – you can still play it, it'll sound a bit different.</p>
          )}
        </>
      ) : (
        <span className="muted small">Any guitar</span>
      )}{' '}
      <button className="link-btn inline" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Change'}</button>
      {open && (
        <div className="filters">
          {[['electric', 'Electric'], ['classical', 'Classical'], ['any', 'Any guitar']].map(([id, label]) => (
            <button key={id} className={current === id ? 'filter active' : 'filter'} onClick={() => choose(id)}>{label}</button>
          ))}
        </div>
      )}
    </div>
  )
}

// Song page: chords and the chord page.
export default function SongPage({ song, startPlaying = false, knownChords, marks, setMarks, goBack }) {
  const key = songKey(song)
  const stage = stageOf(marks[key])
  const missing = missingChords(song, knownChords) || []
  const link = chordSiteLink(song)
  const [shownChord, setShownChord] = useState(null) // chord whose diagram is open
  const { useCapo, setUseCapo } = useCapoSetting()
  const capo = missing.length > 0 ? bestCapo(song, knownChords) : null // easier with a capo? (v0.4)

  // My songbook (#74): tap a stage to pick it, tap again to clear.
  function pickStage(id, e) {
    const next = stage === id ? null : id
    setMarks((all) => withStage(all, key, next))
    if (next === 'known') {
      const r = e.currentTarget.getBoundingClientRect()
      learned(r.left + r.width / 2, r.top + r.height / 2)
    }
  }

  // Tab4u page inside the app (#67). Opens with ▶ (also straight from a list: startPlaying).
  const framed = canFrame(song)
  const [frameOpen, setFrameOpen] = useState(startPlaying)
  // Always start at the top of the song page (title + chords), also when ▶ was pressed far down a list.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, []) // { } matter: an effect may only return a cleanup function

  // Fix link
  const [fixOpen, setFixOpen] = useState(false)
  const [fixUrl, setFixUrl] = useState('')
  const [fixBusy, setFixBusy] = useState(false)
  const [fixError, setFixError] = useState('')

  // Send the link to the dev server. It saves data/link-fixes.json and the app reloads with the new chords.
  async function sendFix(url) {
    setFixBusy(true)
    setFixError('')
    try {
      const res = await fetch('/api/fix-link', { method: 'POST', body: JSON.stringify({ key, url }) })
      const data = await res.json()
      if (!data.ok) throw new Error(data.error)
      setFixOpen(false)
    } catch (e) {
      setFixError(e.message)
    } finally {
      setFixBusy(false)
    }
  }

  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <h2>{song.title}</h2>
      <p className="muted">
        {song.artist}
        {song.difficulty && ` · ${song.difficulty}`}
        {song.capo > 0 && ` · capo ${song.capo}`}
      </p>
      <GuitarBox song={song} songKeyText={key} />

      <div className="stage-picker" role="group" aria-label="My songbook">
        {STAGES.map((x) => (
          <button key={x.id} className={stage === x.id ? 'on ' + x.id : ''} aria-pressed={stage === x.id} onClick={(e) => pickStage(x.id, e)}>
            <Icon name={x.icon} size={18} fill={x.id === 'wish' && stage === 'wish'} /> {x.label}
          </button>
        ))}
      </div>

      <h3>Chords</h3>
      {song.chords ? (
        <>
          {/* Tap a chord → see how to play it (tap again to close) */}
          <div className="chip-row">
            {song.chords.map((c) => (
              <button key={c} className={(missing.includes(c) ? 'chip big missing' : 'chip big') + (shownChord === c ? ' shown' : '')}
                onClick={() => setShownChord(shownChord === c ? null : c)}>{c}</button>
            ))}
          </div>
          <p className="muted small">Tap a chord to see how to play it.</p>

          {/* Easier with capo (v0.4): same sound, chords I know better */}
          {capo && !useCapo && (
            <p className="muted small">
              Easier with a capo.{' '}
              <button className="link-btn inline" onClick={() => setUseCapo(true)}>Turn on capo</button>
            </p>
          )}
          {capo && useCapo && (
            <div className="capo-box">
              <b>Easier with capo</b>
              <p className="muted">
                {capo.capo === 0 ? 'No capo' : `Capo on fret ${capo.capo}`} → play:
                {song.capo > 0 && ` (the chord page uses capo ${song.capo} – this replaces it)`}
              </p>
              <div className="chip-row">
                {capo.chords.map((c) => (
                  <button key={c} className={(capo.missing.includes(c) ? 'chip big missing' : 'chip big') + (shownChord === c ? ' shown' : '')}
                    onClick={() => setShownChord(shownChord === c ? null : c)}>{c}</button>
                ))}
              </div>
              {capo.missing.length > 0 ? (
                <p className="muted small">
                  {capo.missing.length} new {capo.missing.length === 1 ? 'chord' : 'chords'} instead of {missing.length}.
                </p>
              ) : (
                <p className="muted small">You know all these chords!</p>
              )}
              <p className="muted small">
                Reading the chord page: {capo.translate.map((t) => `${t.from} → ${t.to}`).join(' · ')}
              </p>
            </div>
          )}

          {shownChord && <ChordDiagram key={shownChord} chord={shownChord} />}
        </>
      ) : (
        <p className="muted">No chords yet for this song.</p>
      )}

      {song.cover && (
        <p className="cover-note">Chords from another version: <b>{song.cover}</b>. Found by song name only – please check it's the right song. Wrong? Use Fix link.</p>
      )}

      {framed ? (
        <div>
          <button className={frameOpen ? 'link-btn' : 'link-btn main'} onClick={() => setFrameOpen(!frameOpen)}><Icon name={frameOpen ? 'close' : 'play'} size={15} /> {frameOpen ? 'Hide chords' : 'Play now'}</button>{' '}
          <a className="link-btn" href={link.href} target="_blank" rel="noreferrer">Open on Tab4u <Icon name="out" size={14} /></a>
          {/* Loads only after a tap. sandbox: the page can't move us away from the app. */}
          {frameOpen && (
            <div className={'chord-frame' + (isHebrewPage(song) ? ' hebrew' : '')}>
              <iframe src={song.url} title={`${song.title} on Tab4u`} sandbox="allow-scripts allow-same-origin allow-popups allow-forms" />
            </div>
          )}
        </div>
      ) : (
        <a className="link-btn" href={link.href} target="_blank" rel="noreferrer">
          {song.url ? `Play now on ${link.site}` : `Search chords on ${link.site}`}
        </a>
      )}

      {/* Fix link: paste the right Tab4u / Ultimate Guitar page. The dev server reads its chords.
          Only on your computer (npm run dev) – the online app has no server, so the button is hidden there. */}
      {!import.meta.env.DEV ? null : fixOpen ? (
        <div className="fix-box">
          <input
            className="search"
            placeholder="Paste the right Tab4u or Ultimate Guitar link…"
            value={fixUrl}
            onChange={(e) => setFixUrl(e.target.value)}
          />
          <button className="primary" disabled={fixBusy || !fixUrl.trim()} onClick={() => sendFix(fixUrl.trim())}>
            {fixBusy ? 'Reading chords…' : 'Save link'}
          </button>
          <button className="link-btn" onClick={() => setFixOpen(false)}>Cancel</button>
          {fixError && <p className="error">{fixError}</p>}
        </div>
      ) : (
        <p>
          <button className="link-btn" onClick={() => setFixOpen(true)}>Fix link</button>
          {song.fixed && (
            <>
              {' '}<span className="muted">Link fixed by you</span>{' '}
              <button className="link-btn" onClick={() => sendFix('')}>Undo fix</button>
            </>
          )}
        </p>
      )}
    </div>
  )
}
