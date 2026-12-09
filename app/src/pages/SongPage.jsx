import Icon from '../components/Icon.jsx'
import { STAGES, stageOf, withStage } from '../logic/songbook.js'
import { learned } from '../celebrate.js'
import { useEffect, useState } from 'react'
import { missingChords, songKey, chordSiteLink } from '../logic/songs.js'
import Hero from '../components/Hero.jsx'
import { SmallGuitar, ElectricGuitar } from '../components/Art.jsx'
import PlayAlong from '../components/PlayAlong.jsx'
import SmartPlayAlong from '../components/SmartPlayAlong.jsx'
import { isDemo } from '../demo.js'
import bestPlayAlong from '../demo/playalong-best.json'
import ChordDiagram, { DiagramPic } from '../components/ChordDiagram.jsx'
import { chordShapes } from '../logic/diagrams.js'
import { bestCapo } from '../logic/capo.js'
import { noGuitarVersion } from '../logic/match.js'
import { useCapoSetting, useGuitarSetting } from '../settings.js'
import { canFrame, isHebrewPage } from '../logic/frame.js'
import { recommendedGuitar } from '../logic/guitar.js'
import WrongChords from '../components/WrongChords.jsx'
import { songDayTask } from '../logic/today.js'

// The line under the artist (#81): level, guitar (only when we're sure) and capo, each with a small symbol.
const LEVELS = { easy: 1, medium: 2, hard: 3 }
function SongFacts({ song, guitar }) {
  const level = LEVELS[song.difficulty]
  if (!level && !guitar && !(song.capo > 0)) return null
  return (
    <div className="song-facts">
      {level && <span className={'fact level-' + song.difficulty}><LevelBars level={level} /> {song.difficulty}</span>}
      {guitar && <span className="fact"><Icon name={guitar === 'electric' ? 'bolt' : 'guitar'} size={16} /> {guitar}</span>}
      {song.capo > 0 && <span className="fact">capo {song.capo}</span>}
    </div>
  )
}

// 1–3 filled bars = easy / medium / hard
function LevelBars({ level }) {
  return (
    <svg width="16" height="14" viewBox="0 0 16 14" aria-hidden="true">
      {[1, 2, 3].map((n) => <rect key={n} x={(n - 1) * 5.5} y={14 - n * 4.5} width="4" height={n * 4.5} rx="1.2" fill="currentColor" opacity={n <= level ? 1 : 0.25} />)}
    </svg>
  )
}

// Song page: chords and the chord page.
export default function SongPage({ song, knownChords, marks, setMarks, goBack, demo, songStep = null }) {
  const key = songKey(song)
  const stage = stageOf(marks[key])
  const { overrides } = useGuitarSetting()
  const rec = recommendedGuitar(song, key, overrides)
  const guitar = rec && !rec.soft ? rec.type : null // soft = not sure → write nothing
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

  // Tab4u page inside the app (#67). Open as soon as the song page opens (#81).
  const framed = canFrame(song)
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
      <Hero tone="song" title={song.title} dir="auto" sub={song.artist} 
        art={guitar === 'electric' ? <ElectricGuitar height={132} /> : <SmallGuitar height={132} />}
        inside={<SongFacts song={song} guitar={guitar} />} />

      <div className="stage-picker" role="group" aria-label="My songbook">
        {STAGES.map((x) => (
          <button key={x.id} className={stage === x.id ? 'on ' + x.id : ''} aria-pressed={stage === x.id} onClick={(e) => pickStage(x.id, e)}>
            <Icon name={x.icon} size={18} fill={x.id === 'wish' && stage === 'wish'} /> {x.label}
          </button>
        ))}
      </div>

      {/* (#214) today's song step: the day's task lives here, not in the practice list */}
      {songStep && (() => {
        const t = songDayTask(songStep.day, songStep.of)
        return (
          <section className="panel song-day">
            <span className="card-kicker">Today · day {songStep.day} of {songStep.of}</span>
            <b>{t.name}</b>
            <p>{t.task}</p>
            <p className="muted small">Done when: {t.done}</p>
          </section>
        )
      })()}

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
        <p className="muted">{noGuitarVersion(song)
          ? 'This looks like a remix or a dance track – these usually have no guitar version. Try the original song.'
          : 'No chords yet for this song.'}</p>
      )}

      {song.original && song.chords && (
        <p className="cover-note">This is a remix or another version – these are the <b>original song's chords</b>.</p>
      )}

      {song.cover && (
        <p className="cover-note">Chords from another version: <b>{song.cover}</b>. Found by song name only – please check it's the right song.</p>
      )}


      {/* (#276) Play along: the song's chords with a strum / picking, under the chords (#277: Sheer – chords first; it replaced the metronome switch).
          Today's rhythm day of this song (day 2+) opens it. Capo on → the capo chords. */}
      {/* (8 Dec) demo only: the hand-checked songs get the smart play along (whole song, record speed + key, its own strum feel) */}
      {song.chords && isDemo() && bestPlayAlong[key] ? <SmartPlayAlong key={key} song={bestPlayAlong[key]} title={song.title} artist={song.artist} pageCapo={song.capo || 0} startOpen={!!songStep && songStep.day > 1} />
        : song.chords && <PlayAlong key={key + (capo && useCapo ? '-capo' : '')} chords={capo && useCapo ? capo.chords : song.chords} startOpen={!!songStep && songStep.day > 1} />}

      {framed ? (
        // (#277) the chord page always shows here (Sheer: no "Hide chords" / "Open on Tab4u" buttons)
        // sandbox: the page can't move us away from the app.
        <div className={'chord-frame' + (isHebrewPage(song) ? ' hebrew' : '')}>
          <iframe src={song.url} title={`${song.title} on Tab4u`} sandbox="allow-scripts allow-same-origin allow-popups allow-forms" />
        </div>
      ) : song.url && song.chords ? (
        // Songs that can't open inside the app (Ultimate Guitar, #142): one big button + every chord's shape here,
        // so you look at the song there and the finger shapes here
        <section className="panel play-out">
          <a className="primary play-out-btn" href={link.href} target="_blank" rel="noreferrer">
            Open the song on {link.site} <Icon name="out" size={16} />
          </a>
          <p className="muted small">It opens in a new tab. On a computer, put the two windows side by side.</p>
          <h3>The shapes for this song</h3>
          <div className="shape-grid">
            {song.chords.map((c) => {
              const shape = chordShapes(c)[0]
              return (
                <div key={c} className={'shape-cell' + (missing.includes(c) ? ' missing' : '')}>
                  <b>{c}</b>
                  {shape ? <DiagramPic shape={shape} label={`How to play ${c}`} /> : <span className="muted small">no diagram</span>}
                </div>
              )
            })}
          </div>
        </section>
      ) : (
        <a className="link-btn" href={link.href} target="_blank" rel="noreferrer">
          {song.url ? `Play now on ${link.site}` : `Search chords on ${link.site}`}
        </a>
      )}

      {/* (#211) a friend can tell us about wrong / missing chords – (#277) under the chord page */}
      {!demo && <WrongChords key={key} song={song} />}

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
