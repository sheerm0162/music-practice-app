import { useEffect } from 'react'
import Mascot from '../components/Mascot.jsx'

// Public case study page (#47) at /case-study – no login. One link for the CV.
// Screenshots: public/case-study/*.png (taken from the demo).
// Video: put the file at public/case-study/demo.mp4 and set HAS_VIDEO = true.
const HAS_VIDEO = false

const SHOTS = [
  { src: 'home.png', caption: 'Home – my week, my streak, the next chord to learn' },
  { src: 'bychord.png', caption: 'Learn a chord – diagram + the songs it unlocks' },
  { src: 'practice.png', caption: 'Practice – songs I can play now, easiest first' },
  { src: 'song.png', caption: 'Song page – chords I know vs. missing, link to the chord page' },
  { src: 'progress.png', caption: 'Progress – practice days and weekly goal' },
]

const VERSIONS = [
  { v: 'v0.1', what: 'My playlist + chords I know → songs I can play, next chord to learn, streak', goal: 'Find 5 songs I can play from my own playlist', ok: true },
  { v: 'v0.2', what: 'Login with an email code + sync between phone and computer', goal: 'Mark a chord on the iPhone, see it on the computer', ok: true },
  { v: 'v0.3', what: 'Chord diagrams with easier versions, explained in plain words', goal: 'Learn a new chord without leaving the app', ok: true },
  { v: 'v0.4', what: '"Easier with a capo" – same song, chords I already know', goal: 'More playable songs without learning new chords', ok: true },
  { v: 'v0.5', what: 'Recommended guitar per song (⚡ electric / 🪕 classical)', goal: 'A mark only – never hide a song', ok: true },
]

const DECISIONS = [
  {
    title: 'Exact chords, not "close enough"',
    text: 'I first matched C9 as C. Testing it myself, songs marked "you can play" weren\'t really playable. Changed to exact chords – fewer songs, but the list can be trusted.',
  },
  {
    title: 'Links, not lyrics',
    text: 'Chord sites don\'t allow copying their sheets. The app keeps only chord names and opens the original page. Diagrams come from an open (MIT) library.',
  },
  {
    title: 'Prototype by hand, then automate',
    text: 'For the songs the search missed, I first searched by hand to learn what works (other spellings, composers, covers). Then I turned those steps into one "smart search" for every new playlist.',
  },
  {
    title: 'Never hide a song',
    text: 'Guitar type and capo help, but any song can be played on any guitar. So they are marks and options – off by default – not filters that make songs disappear.',
  },
  {
    title: 'Buy the boring parts',
    text: 'Login and the database use Supabase instead of my own server: ready in a day, free, and every user sees only their own data (row-level security).',
  },
  {
    title: 'Data behind the login',
    text: 'The chord data first shipped inside the app\'s code – readable by anyone. It now lives in a private table only logged-in users can read. Visitors get a small demo instead.',
  },
]

export default function CaseStudy({ onDemo }) {
  useEffect(() => {
    document.title = 'Guitar Practice – case study'
    const root = document.getElementById('root')
    root.classList.add('wide')
    return () => root.classList.remove('wide')
  }, [])

  return (
    <article className="cs">
      <header className="cs-hero">
        <Mascot mood="happy" color="orange" size={84} />
        <span className="card-kicker">Case study · side project</span>
        <h1>Guitar Practice</h1>
        <p className="cs-lead">An app that turns <b>my own playlist</b> into a practice plan: which songs I can already play, and which chord to learn next to unlock more.</p>
        <div className="cs-actions">
          <button className="primary demo-btn" onClick={onDemo}>🎸 Try the demo</button>
          <span className="muted small">No sign-up · 31 sample songs</span>
        </div>
      </header>

      <section className="cs-numbers">
        <div className="stat"><span className="stat-num">1,217</span><span className="stat-label">songs in my playlist</span></div>
        <div className="stat"><span className="stat-num">94%</span><span className="stat-label">matched with chords</span></div>
        <div className="stat"><span className="stat-num">5</span><span className="stat-label">versions shipped in 8 days</span></div>
        <div className="stat"><span className="stat-num">46</span><span className="stat-label">product decisions logged</span></div>
      </section>

      <section className="cs-section">
        <h2>The problem</h2>
        <p>Beginner guitar players who play for fun lose motivation. They don't know which of the songs they love they can already play, or which chord to learn next. Today it means searching every song by hand, checking its chords, and comparing them to what you know.</p>
      </section>

      <section className="cs-section">
        <h2>The user – me</h2>
        <p>I play for fun and know a few chords. Music I love motivates me – exercises don't. What I wanted was one sentence:</p>
        <blockquote className="cs-quote">"Learn chord X and you can play 7 more songs from your playlist."</blockquote>
        <p><b>Insight:</b> the user's own music is the motivation. "Learn this chord, unlock these songs" turns practice into a goal you care about.</p>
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
        <p>Small versions, each with one success goal I tested on my own phone before moving on.</p>
        <ol className="cs-versions">
          {VERSIONS.map((x) => (
            <li key={x.v}>
              <span className="cs-v">{x.v}</span>
              <span className="card-col">
                <b>{x.what}</b>
                <span className="muted small">Goal: {x.goal} {x.ok && '✅'}</span>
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
          <li><b>Data:</b> Apple Music playlist export → a Python tool finds each song's chord page (Tab4u / Ultimate Guitar) and reads the chord names only.</li>
          <li><b>App:</b> React + Vite, installable on the iPhone home screen (PWA), hosted on Vercel.</li>
          <li><b>Accounts:</b> Supabase – email code login, data synced between devices.</li>
          <li><b>Offline:</b> a service worker saves the app on the phone, so it opens and works with no internet; changes are sent when it's back.</li>
          <li><b>Built with AI:</b> I worked with Claude Code as my engineer – I owned the problem, scope, priorities and every product decision; it wrote and explained the code.</li>
        </ul>
      </section>

      <section className="cs-section">
        <h2>What I learned</h2>
        <ul className="cs-list">
          <li>Testing on myself found the biggest problems early (C9 ≠ C; "nothing may show below the tab bar"; airplane mode showed the app didn't open offline yet – now it does).</li>
          <li>Writing every decision down with its "why" made changes cheap – I always knew what a change would break.</li>
          <li>Automation has a limit: smart search stopped finding new songs – the rest need a human or a better source.</li>
        </ul>
      </section>

      <section className="cs-section">
        <h2>Next</h2>
        <p>Open it to other users: a welcome setup (chords you know, capo yes/no), import any playlist, and keep showing songs while their chords are still being found.</p>
      </section>

      <footer className="cs-footer">
        <button className="primary demo-btn" onClick={onDemo}>🎸 Try the demo</button>
      </footer>
    </article>
  )
}
