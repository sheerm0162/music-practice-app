import { useLayoutEffect, useRef, useState } from 'react'
import Mascot from '../components/Mascot.jsx'
import { Record, ChordPick, MetronomeArt } from '../components/Art.jsx'

// The intro for friends (#148): the link I send is /join → a few short slides (swipe or Next), then the sign-up form.
// open = sign-up is open (today only on my computer – the /join lock, #62). When closed: "Sign-up opens soon" + demo.
const SLIDES = [
  { tone: 'violet', art: <Mascot mood="happy" color="pink" size={130} />, kicker: 'Play Your List', title: 'Learn guitar with the songs you love', text: 'A personal learning path built from your own songs – not songs someone else picked for you.' },
  { tone: 'music', art: <Record size={140} />, kicker: 'Step 1', title: 'Add your playlist', text: 'Paste a YouTube Music link, or add a file from Spotify or Apple Music. We find the chords.' },
  { tone: 'chords', art: <ChordPick chord="G" size={130} />, kicker: 'Step 2', title: 'See what you can play', text: 'The songs you can play now – and the one chord that opens the most new songs.' },
  { tone: 'orange', art: <MetronomeArt size={130} />, kicker: 'Step 3', title: 'Practice that fits your day', text: 'Short practice: chords, strumming and your songs.' },
]

// Back from the demo (#186): start on the last slide (where "Try the demo" was), not slide 1
const BACK_KEY = 'intro-at-end'
const backFromDemo = () => {
  try { return sessionStorage.getItem(BACK_KEY) === '1' } catch { return false }
}

export default function Intro({ open, onStart, onDemo }) {
  const track = useRef(null)
  const [at, setAt] = useState(() => (backFromDemo() ? SLIDES.length - 1 : 0))
  useLayoutEffect(() => {
    if (!backFromDemo() || !track.current) return
    track.current.scrollLeft = (SLIDES.length - 1) * track.current.clientWidth // no animation
    try { sessionStorage.removeItem(BACK_KEY) } catch { /* storage blocked */ }
  }, [])
  function demo() {
    try { sessionStorage.setItem(BACK_KEY, '1') } catch { /* storage blocked */ }
    onDemo()
  }
  const last = at === SLIDES.length - 1
  const go = (i) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' })
  // Swiping moves the track (scroll-snap) → the dots follow
  const onScroll = (e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))

  return (
    <div className="page intro">
      <div className="intro-track" ref={track} onScroll={onScroll}>
        {SLIDES.map((s, i) => (
          <section key={i} className="intro-slide" aria-label={`${i + 1} of ${SLIDES.length}`}>
            <header className={'hero hero-' + s.tone + ' intro-hero'}>
              <div className="intro-art">{s.art}</div>
              <span className="card-kicker">{s.kicker}</span>
              <h2>{s.title}</h2>
            </header>
            <p className="intro-text">{s.text}</p>
          </section>
        ))}
      </div>

      <div className="intro-dots" role="tablist">
        {SLIDES.map((_, i) => (
          <button key={i} className={i === at ? 'on' : ''} aria-label={`Slide ${i + 1}`} aria-selected={i === at} role="tab" onClick={() => go(i)} />
        ))}
      </div>

      <div className="intro-actions">
        {!last ? (
          <>
            <button className="primary" onClick={() => go(at + 1)}>Next</button>
            <button className="link-btn" onClick={() => go(SLIDES.length - 1)}>Skip</button>
          </>
        ) : (
          <>
            {open ? <button className="primary" onClick={onStart}>Create my account</button> : <p className="muted">Sign-up opens soon. Meanwhile, look around:</p>}
            <button className={open ? 'link-btn' : 'primary'} onClick={demo}>Try the demo</button>
            <p className="muted small">Free · No password – a code to your email</p>
          </>
        )}
        <a className="muted small" href="/">Already have an account? Log in</a>
      </div>
    </div>
  )
}
