import { useEffect } from 'react'
import Mascot from '../components/Mascot.jsx'

// Public case study page (#47) at /case-study – no login. One link for the CV.
// Screenshots: public/case-study/*.png (taken from the demo).
// Video: put the file at public/case-study/demo.mp4 and set HAS_VIDEO = true.
const HAS_VIDEO = false

// Keep in sync with the app: retake these + update VERSIONS / DECISIONS when the app changes (and the README).
// Keep it short: full history is in docs/01-decisions.md.
const SHOTS = [
  { src: 'home.png', caption: 'Home – streak, today\'s practice, next chord' },
  { src: 'playlist.png', caption: 'My playlist – easiest first' },
  { src: 'bychord.png', caption: 'Learn a chord – diagram and sound' },
  { src: 'practice.png', caption: 'Daily practice – 4 short steps' },
  { src: 'rhythm.png', caption: 'Strumming and picking with sound' },
  { src: 'song.png', caption: 'Song page – chords and Play along' },
]

const VERSIONS = [
  { v: 'MVP', what: 'My playlist + my chords → songs I can play now', goal: 'Find 5 playable songs in my own playlist', ok: true },
  { v: 'Retention', what: 'Login, phone–computer sync, daily practice with streaks', goal: 'Practice every day from my phone', ok: true },
  { v: 'Learning path', what: '"Next chord" ranked by songs unlocked × ease', goal: 'Beginners get A or E before F', ok: true },
  { v: 'Scale', what: 'Onboarding, background chord search, shared song library', goal: 'Playable songs on day one', ok: true },
  { v: 'Friends', what: 'Multi-user search, better matching, points and challenges', goal: '25 friends import at the same time', ok: true },
  { v: 'Launch', what: 'Open sign-up: YouTube, Apple Music and Spotify import, Play along', goal: 'Friends join and play from their phone', ok: false },
]

const DECISIONS = [
  { title: 'Trust over reach', text: 'C9 used to count as C, so "you can play" wasn\'t true. Exact chord matching: fewer songs, but a list users trust.' },
  { title: 'Optimize for the beginner', text: 'The "next chord" kept picking F, the hardest one. The formula now weighs difficulty, so first steps feel achievable.' },
  { title: 'Solve the cold start', text: 'New users waited minutes for chords. I pre-searched 23,000 popular songs, so most playlists show playable songs at once.' },
  { title: 'Measure, then fix by numbers', text: 'I measured every user\'s playlist against the library (82% found instantly) and turned each manual fix into a search rule.' },
  { title: 'Respect content owners', text: 'The app stores chord names only and links to the original chord site. Playlists come through official APIs or the user\'s own export.' },
]

export default function CaseStudy({ onDemo }) {
  useEffect(() => {
    document.title = 'Play Your List – case study'
    const root = document.getElementById('root')
    root.classList.add('wide')
    return () => root.classList.remove('wide')
  }, [])

  return (
    <article className="cs">
      <header className="cs-hero">
        <Mascot mood="happy" color="orange" size={84} />
        <span className="card-kicker">Product case study · side project</span>
        <h1>Play Your List</h1>
        <p className="cs-lead">A web app that turns <b>your own playlist</b> into a guitar practice plan: which songs you can already play, and which chord to learn next to unlock more.</p>
        <p className="cs-role"><b>My role:</b> product owner from idea to launch – discovery, scope, priorities, UX, testing and data. Built with Claude Code as my engineer.</p>
        <div className="cs-actions">
          <button className="primary demo-btn" onClick={onDemo}>Try the demo</button>
          <span className="muted small">No sign-up · 33 sample songs</span>
        </div>
      </header>

      <section className="cs-numbers">
        <div className="stat"><span className="stat-num">94%</span><span className="stat-label">of my 1,217-song playlist matched with chords</span></div>
        <div className="stat"><span className="stat-num">23,000</span><span className="stat-label">songs in the shared chord library</span></div>
        <div className="stat"><span className="stat-num">14</span><span className="stat-label">days from idea to live web app</span></div>
        <div className="stat"><span className="stat-num">280+</span><span className="stat-label">product decisions logged</span></div>
      </section>

      <section className="cs-section">
        <h2>The problem</h2>
        <p>Beginner guitar players lose motivation. They don't know which songs they love they can already play, or which chord to learn next.</p>
        <blockquote className="cs-quote">"Learn chord X and you can play 7 more songs from your playlist."</blockquote>
        <p><b>Insight:</b> your own music is the motivation. I built it for myself – now friends use it with their own playlists.</p>
      </section>

      {HAS_VIDEO && (
        <section className="cs-section">
          <h2>See it in 60 seconds</h2>
          <video className="cs-video" src="/case-study/demo.mp4" controls playsInline preload="metadata" />
        </section>
      )}

      <section className="cs-section">
        <h2>What I built</h2>
        <div className="cs-shots">
          {SHOTS.map((s) => (
            <figure key={s.src}>
              <img src={`/case-study/${s.src}`} alt={s.caption} loading="lazy" />
              <figcaption>{s.caption}</figcaption>
            </figure>
          ))}
        </div>
      </section>

      <section className="cs-section">
        <h2>How I worked</h2>
        <p>Small releases, each with one success goal tested on a real phone.</p>
        <ol className="cs-versions">
          {VERSIONS.map((x) => (
            <li key={x.v}>
              <span className="cs-v">{x.v}</span>
              <span className="card-col">
                <b>{x.what}</b>
                <span className="muted small">Goal: {x.goal} · {x.ok ? '✓ met' : 'in progress'}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="cs-section">
        <h2>Key decisions & trade-offs</h2>
        <div className="cs-decisions">
          {DECISIONS.map((d) => (
            <div key={d.title} className="cs-card">
              <b>{d.title}</b>
              <p>{d.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="cs-section">
        <h2>How it works</h2>
        <ul className="cs-list">
          <li><b>Playlist in:</b> YouTube Music, Apple Music or Spotify.</li>
          <li><b>Chords:</b> a background search finds each song's chords and saves the chord names only.</li>
          <li><b>Play along:</b> the app plays the song's chords with a strum, and you play with it. In the demo, all 33 songs play the whole song like the record: its speed, key and own strum, each checked bar by bar against the real recording.</li>
          <li><b>Stack:</b> React + Vite (installable PWA), Supabase, Vercel – all free plans.</li>
          <li><b>Built with AI:</b> I owned the problem, scope and every product decision; Claude Code wrote the code.</li>
        </ul>
      </section>

      <footer className="cs-footer">
        <button className="primary demo-btn" onClick={onDemo}>Try the demo</button>
      </footer>
    </article>
  )
}
