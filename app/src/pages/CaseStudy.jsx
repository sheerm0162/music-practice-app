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
  { src: 'bychord.png', caption: 'Learn a chord – diagram, sound, easier versions' },
  { src: 'practice.png', caption: 'Today\'s practice – 4 short steps + a bonus' },
  { src: 'rhythm.png', caption: 'Rhythm – chord changes, strumming and picking with sound' },
  { src: 'song.png', caption: 'Song page – its chords, Play along (the app plays the song\'s chords with a strum), then the full chord sheet' },
]

// Milestones, each with one testable success goal (the full version history is in docs/01-decisions.md)
const VERSIONS = [
  { v: 'MVP', what: 'The core value: my playlist + the chords I know → the songs I can play now and the next chord to learn', goal: 'Find 5 songs I can play from my own 1,217-song playlist', ok: true },
  { v: 'Retention', what: 'Email-code login, sync between phone and computer, and a daily 5-step practice plan with streaks, quizzes and real sound', goal: 'I practice from my phone every day, without other apps', ok: true },
  { v: 'Learning path', what: 'A "next chord" ranked by songs unlocked × how easy the chord is, capo suggestions, and an easiest-first playlist', goal: 'Beginners get A or E before the hard F chord', ok: true },
  { v: 'Scale', what: 'Onboarding for new users, a background service that finds missing chords, and a shared library of Israel\'s most-streamed songs', goal: 'A new user gets playable songs on day one', ok: true },
  { v: 'Coverage', what: 'Two more chord sources for English songs, and the most-played guitar songs added to the library', goal: 'Double the English songs with chords (563 → 1,196)', ok: true },
  { v: 'Friends', what: 'Each user searches only their own songs, stricter artist matching, smarter YouTube and Hebrew-name search, vibrations on Android, a personal Home greeting, song suggestions from the shared library, a "Next step" bar between practice steps, points for every step with a level-up screen, a daily strumming or picking step, and a "stage is ready" card that offers songs you can play now, a cleaner settings-list profile, and a chord search that keeps going when you switch apps, a server search that runs every minute even with the app closed (2 tries a song, missed songs searched again later, a 6-hour pause when a site shows a bot check), the phone\'s Back gesture going to the previous screen instead of leaving the app, a Listen-quiz speaker that hears taps near its edge, short Hebrew titles in English letters matched, Hebrew artists found by their English names ("Itay Levi" = איתי לוי), remixes shown with the original song\'s chords or an honest "no guitar version", a search that keeps going when one chord site is slow, and a 3rd English chord site, all-Hebrew songs that find the library\'s copy under the artist\'s English name, musical songs found by their show name, a "Not the right chords? Tell us" button, a 4-step daily practice (2 quizzes, one practice with the chord you learn, your song over 3 days) with a hidden bonus and weekly 10-in-a-row challenges, and fixes from the first phone test', goal: '25 friends can sign up and import at the same time', ok: true },
  { v: 'Launch', what: 'Open sign-up from the phone: YouTube Music import through the official API, an Apple Music playlist link (up to 300 songs), a guided Spotify / Apple Music export file, a start with 31 well-known songs for people with no playlist, a demo that leads straight to sign-up, a sign-up that survives a page reload, first-day polish for beginners with a first song in the first week, one star-rating question after the first full practice day, a "Your playlist is ready" pop-up when the song search ends, the pick mascot as the app icon and the WhatsApp link preview, a playful "add more songs I can play now" card when only a few songs are playable, and an Add-to-Home-Screen offer after the first practice', goal: 'Friends join and start playing from their phone', ok: false },
]

// Decision → why → result. Product thinking first, technology second.
const DECISIONS = [
  {
    title: 'Trust over reach',
    text: 'At first C9 counted as C, so songs marked "you can play" weren\'t really playable. I switched to exact chord matching: fewer songs, but a list users can trust.',
  },
  {
    title: 'Optimize for the beginner',
    text: 'The "next chord" first picked the chord that unlocked the most songs – often F, the hardest beginner chord. I changed the formula to weigh difficulty, so the first steps feel achievable.',
  },
  {
    title: 'Solve the cold start',
    text: 'New users waited minutes for chords to be found. I pre-searched Israel\'s most-streamed songs – and later the most-played songs on guitar (~9,600 in all), so most new playlists show playable songs at once.',
  },
  {
    title: 'Manual first, then automate',
    text: 'For songs the search missed, I first searched by hand to learn the patterns (other spellings, covers, medleys). Then I turned them into rules in the automatic search.',
  },
  {
    title: 'Debug with real data, then fix the system',
    text: 'A friend\'s playlist had 148 songs without chords. I ran the real server search step by step on his songs and found 5 causes – the biggest: a missed song was never searched again, so every later fix helped only new songs. Instead of resetting songs by hand, missed songs now get a 2nd try right away and are searched again when the search improves. Measuring showed 88% of the search time was our own waiting, so each site now keeps its own polite pace in parallel: 2× faster, and 62 of 62 test songs found (was 60).',
  },
  {
    title: 'Use open data, then check it by hand',
    text: 'Only 46% of Hebrew songs had an artist name in English, so a playlist that writes "Itay Levi" could miss איתי לוי. Open music data (Wikidata, MusicBrainz) raised it to 84% for free. I checked every name that sounds different by hand and removed 37 wrong hits (a band called "The Jews" came back as "Jewish people"). A test on the whole library: 4.6% → 84% found, and 0 new wrong matches.',
  },
  {
    title: 'Measure the real experience, then fix by numbers',
    text: 'I measured every user\'s playlist against the library: 82% of guitar songs got chords instantly, 18% were real misses. That number now guides the work (84% a day later) – each manual fix became a code rule (stylized names like P!nk, "ft." in titles, a slow site no longer stopping everything), and a promising new chord site was measured first: 12 hits looked good, only 6 were real chord sheets.',
  },
  {
    title: 'Buy, don\'t build, the commodity parts',
    text: 'Login, database and hosting use Supabase and Vercel free plans: live in days, at $0, with row-level security so each user sees only their own data.',
  },
  {
    title: 'Respect content owners',
    text: 'The app stores only chord names and shows each song on the original chord site. Playlists come in through official APIs or the user\'s own export – no scraping.',
  },
  {
    title: 'Check the rules before building',
    text: 'Before adding a second chord site I checked each option for frame blocking, terms and robots.txt. None allowed showing their pages inside the app, so I didn\'t build it and improved the outside link instead.',
  },
  {
    title: 'Measure the gap, then pick the source',
    text: 'Data showed the main chord site had only 36% of the top English songs. I checked which other sites allow programs to search them; the biggest one answered with a bot check, so I stopped and used two that allow it. English songs with chords went from 563 to 1,098.',
  },
  {
    title: 'Make the habit achievable',
    text: 'Learning a new song every day felt like too much. Now a song stays in the daily practice until it\'s done on 3 different days, and each user chooses how many steps count the day (all steps by default).',
  },
  {
    title: 'Look past your own data source',
    text: 'The library came from streaming charts, so it missed songs people actually play on guitar. Comparing it with the most-viewed songs on a chord site found ~1,000 Hebrew guitar classics that weren\'t in it.',
  },
  {
    title: 'Protect the data',
    text: 'The chord library first shipped inside the app\'s code, readable by anyone. I moved it to a private database table that only logged-in users can read. Visitors get a small demo instead.',
  },
  {
    title: 'Design for real phone behavior',
    text: 'On iPhone a Home Screen app has its own login, separate from Safari. First I asked for "Add to Home Screen" before sign-up, so friends logged in once. But asking people to install an app they haven\'t seen is a big ask, so now the app asks after their first practice step: "Keep your progress one tap away". One extra email code, for a much easier start.',
  },
  {
    title: 'Test as a brand-new user',
    text: 'I signed up again with a fresh account and only 2 chords. The app said "you can play 0", the quiz asked about chords I never learned, and pop-ups covered the buttons. Each one was invisible on my own account. Fixes: easy songs 1–2 chords away, quiz answers only from chords you know (the 10-question challenge from 5 chords), smaller pop-ups.',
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
        <span className="card-kicker">Product case study · side project</span>
        <h1>Play Your List</h1>
        <p className="cs-lead">A web app that turns <b>your own playlist</b> into a guitar practice plan: which songs you can already play, and which chord to learn next to unlock more.</p>
        <p className="cs-role"><b>My role:</b> product owner from idea to launch – discovery, scope, priorities, UX, testing and data. Built with Claude Code as my engineer.</p>
        <div className="cs-actions">
          <button className="primary demo-btn" onClick={onDemo}>Try the demo</button>
          <span className="muted small">No sign-up · 31 sample songs</span>
        </div>
      </header>

      <section className="cs-numbers">
        <div className="stat"><span className="stat-num">94%</span><span className="stat-label">of my 1,217-song playlist matched with chords</span></div>
        <div className="stat"><span className="stat-num">~9,600</span><span className="stat-label">popular songs pre-searched for new users</span></div>
        <div className="stat"><span className="stat-num">14</span><span className="stat-label">days from idea to live web app</span></div>
        <div className="stat"><span className="stat-num">175+</span><span className="stat-label">product decisions logged</span></div>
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
        <p>Small releases, each with one clear success goal. I tested every goal on a real phone before moving on.</p>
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
          <li><b>Playlist in:</b> a YouTube Music link (official YouTube API), an Apple Music playlist link (up to 300 songs), or a Spotify / Apple Music export file. "Update my playlist" adds only the new songs.</li>
          <li><b>Play along:</b> every song page can play the song's chords in order with a strum or picking pattern, so you practice that exact song with the app. Today's strumming challenge opens ready on its chord.</li>
          <li><b>Chords:</b> a server function (Vercel, free plan) finds each missing song's chord page (Tab4u first, then Chordie and Chords-and-tabs for English songs) and saves the chord names only – while the user explores, and every 30 minutes even when the app is closed (a free GitHub timer). Songs not found are searched again every day (up to 300 a day), and every user's missing songs are sent to the search once a day, also from old playlists. Popular songs are ready ahead of time. Hebrew songs are also found by their English spelling ("Malkat Hador" = מלכת הדור) with a sound-alike key. A cover is found under the original singer when its lyrics match the chord page (same name is not enough), and artists with two names (רביד פלוטניק = נצ'י נצ') are matched.</li>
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
