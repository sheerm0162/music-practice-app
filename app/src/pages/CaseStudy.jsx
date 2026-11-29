import { useEffect } from 'react'
import Mascot from '../components/Mascot.jsx'

// Public case study page (#47) at /case-study – no login. One link for the CV.
// Screenshots: public/case-study/*.png (taken from the demo).
// Video: put the file at public/case-study/demo.mp4 and set HAS_VIDEO = true.
const HAS_VIDEO = false

// Keep in sync with the app: retake these + update VERSIONS / DECISIONS when the app changes (and the README).
const SHOTS = [
  { src: 'home.png', caption: 'Home – my week, my streak, today\'s practice, the next chord to learn' },
  { src: 'playlist.png', caption: 'My playlist – easiest first, what I can play now' },
  { src: 'map.png', caption: 'Music map – play now, 1 chord away, 2 chords away' },
  { src: 'bychord.png', caption: 'Learn a chord – diagram, sound, easier versions' },
  { src: 'practice.png', caption: 'Today\'s practice – 5 short steps' },
  { src: 'rhythm.png', caption: 'Rhythm – chord changes, strumming and picking with sound' },
  { src: 'song.png', caption: 'Song page – chords, finger shapes, the chord page' },
]

const VERSIONS = [
  { v: 'v0.1', what: 'My playlist + chords I know → songs I can play, next chord to learn, streak', goal: 'Find 5 songs I can play from my own playlist', ok: true },
  { v: 'v0.2', what: 'Login with an email code + sync between phone and computer', goal: 'Mark a chord on the iPhone, see it on the computer', ok: true },
  { v: 'v0.3', what: 'Chord diagrams with easier versions, explained in plain words', goal: 'Learn a new chord without leaving the app', ok: true },
  { v: 'v0.4', what: '"Easier with a capo" – same song, chords I already know', goal: 'More playable songs without learning new chords', ok: true },
  { v: 'v0.5', what: 'Recommended guitar per song (electric / classical)', goal: 'A mark only – never hide a song', ok: true },
  { v: 'v0.6', what: 'New design – a colorful card on top of every page, own drawings', goal: 'Feels like an app, not a spreadsheet', ok: true },
  { v: 'v0.7', what: 'Practice: daily 5-step plan, quizzes, chord changes, strumming and picking patterns with real sound', goal: 'A full practice day inside the app', ok: true },
  { v: 'v0.8', what: 'Music map + easiest-first playlist + a "next chord" that weighs how hard the chord is', goal: 'Beginners get A or E before F', ok: true },
  { v: 'v0.9', what: 'Welcome setup for new users + a server that finds missing chords 24/7 + a library of Israel\'s 2,000 most-played songs', goal: 'A new user gets songs with chords on day one', ok: true },
  { v: 'v1.0', what: 'Open sign-up with an Add-to-Home-Screen step · pick your music app: YouTube Music link, or a guided Spotify / Apple Music export + intro slides for friends', goal: 'Friends can join from their phone', ok: false },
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
    title: 'Weigh difficulty, not just count',
    text: 'The "next chord" first picked the chord that unlocked the most songs – often F, a hard barre chord. Now it\'s songs unlocked × how easy the chord is, so beginners start with A or E.',
  },
  {
    title: 'Check the rules before building',
    text: 'English songs can\'t open inside the app. Before adding another chord site I checked every option – frame blocking, terms, robots.txt. None allowed it, so I didn\'t build it, and improved the outside link instead.',
  },
  {
    title: 'Solve the cold start',
    text: 'A new user waited minutes for chords to be found. So the app searches Israel\'s 2,000 most-streamed songs ahead of time – most new playlists find chords at once.',
  },
  {
    title: 'Official APIs only',
    text: 'YouTube playlists come in through the official YouTube API. Spotify and Apple don\'t allow it for free, so the app guides users through an export instead of scraping.',
  },
  {
    title: 'Data behind the login',
    text: 'The chord data first shipped inside the app\'s code – readable by anyone. It now lives in a private table only logged-in users can read. Visitors get a small demo instead.',
  },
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
        <span className="card-kicker">Case study · side project</span>
        <h1>Play Your List</h1>
        <p className="cs-lead">An app that turns <b>my own playlist</b> into a practice plan: which songs I can already play, and which chord to learn next to unlock more.</p>
        <div className="cs-actions">
          <button className="primary demo-btn" onClick={onDemo}>Try the demo</button>
          <span className="muted small">No sign-up · 31 sample songs</span>
        </div>
      </header>

      <section className="cs-numbers">
        <div className="stat"><span className="stat-num">1,217</span><span className="stat-label">songs in my playlist</span></div>
        <div className="stat"><span className="stat-num">94%</span><span className="stat-label">matched with chords</span></div>
        <div className="stat"><span className="stat-num">14</span><span className="stat-label">days from idea to live web app</span></div>
        <div className="stat"><span className="stat-num">150+</span><span className="stat-label">product decisions logged</span></div>
      </section>

      <section className="cs-section">
        <h2>The problem</h2>
        <p>Beginner guitar players who play for fun lose motivation. They don't know which of the songs they love they can already play, or which chord to learn next. Today it means searching every song by hand, checking its chords, and comparing them to what you know.</p>
      </section>

      <section className="cs-section">
        <h2>The user – me, then my friends</h2>
        <p>I play for fun and know a few chords. Music I love motivates me – exercises don't. What I wanted was one sentence:</p>
        <blockquote className="cs-quote">"Learn chord X and you can play 7 more songs from your playlist."</blockquote>
        <p><b>Insight:</b> the user's own music is the motivation. "Learn this chord, unlock these songs" turns practice into a goal you care about.</p>
        <p><b>From me to friends:</b> I started it as a tool for myself. Now my friends use it too, each with their own playlist – so it grew from one user's need into a product for other people, with sign-up, their own music apps and a shared chord library.</p>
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
                <span className="muted small">Goal: {x.goal} {x.ok && '· passed'}</span>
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
          <li><b>Playlist in:</b> a YouTube Music link (official YouTube API) or a Spotify / Apple Music export file.</li>
          <li><b>Chords:</b> a server function (Vercel, free plan) finds each missing song's chord page and saves the chord names only – while the user explores, and every 30 minutes even when the app is closed (a free GitHub timer). Popular songs are ready ahead of time. Hebrew songs are also found by their English spelling ("Malkat Hador" = מלכת הדור) with a sound-alike key.</li>
          <li><b>Sound:</b> metronome, strumming and picking patterns with the Web Audio API.</li>
          <li><b>App:</b> React + Vite, installable on the iPhone home screen (PWA), hosted on Vercel.</li>
          <li><b>Accounts:</b> Supabase – email code login, data synced between devices.</li>
          <li><b>Offline:</b> a service worker saves the app on the phone, so it opens and works with no internet; changes are sent when it's back.</li>
          <li><b>Built with AI:</b> I worked with Claude Code as my engineer – I owned the problem, scope, priorities and every product decision; it wrote and explained the code.</li>
        </ul>
      </section>

      <footer className="cs-footer">
        <button className="primary demo-btn" onClick={onDemo}>Try the demo</button>
      </footer>
    </article>
  )
}
