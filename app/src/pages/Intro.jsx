import Mascot from '../components/Mascot.jsx'

// The intro page for friends (#148): the link I send is /join → this page first, then the sign-up form.
// open = sign-up is open (today only on my computer – the /join lock, #62). When closed: "Sign-up opens soon" + demo.
const STEPS = [
  { n: 1, title: 'Add your playlist', text: 'Paste a YouTube Music playlist link, or add a file from Spotify / Apple Music.' },
  { n: 2, title: 'See what you can play', text: 'We find the chords of your songs, show the ones you can play now – and the next chord that opens the most songs.' },
  { n: 3, title: 'Practice a little every day', text: 'Short daily practice: chords, strumming and your own songs. Easiest first.' },
]
const SHOTS = [
  { src: 'home.png', caption: 'Your week and the next chord to learn' },
  { src: 'bychord.png', caption: 'Every chord, explained simply' },
  { src: 'practice.png', caption: 'Songs you can play now' },
]

export default function Intro({ open, onStart, onDemo }) {
  return (
    <div className="page intro">
      <header className="hero hero-violet login-hero">
        <Mascot mood="happy" color="pink" size={96} />
        <h1>Play Your List</h1>
        <span className="streak-sub">Learn guitar with the songs you already love</span>
      </header>

      <p className="intro-lead">Most guitar apps teach you their songs. This one starts from <b>your</b> playlist and shows you the shortest way to play it.</p>

      <ol className="intro-steps">
        {STEPS.map((s) => (
          <li key={s.n}>
            <span className="intro-n">{s.n}</span>
            <div><b>{s.title}</b><p className="muted">{s.text}</p></div>
          </li>
        ))}
      </ol>

      <div className="intro-shots">
        {SHOTS.map((s) => (
          <figure key={s.src}>
            <img src={`/case-study/${s.src}`} alt={s.caption} loading="lazy" />
            <figcaption className="muted small">{s.caption}</figcaption>
          </figure>
        ))}
      </div>

      <p className="muted small intro-facts">For people new to guitar and beginners · Free · No password – you log in with a code sent to your email</p>

      <div className="intro-actions">
        {open ? (
          <button className="primary" onClick={onStart}>Create my account</button>
        ) : (
          <p className="muted">Sign-up opens soon. Meanwhile, look around:</p>
        )}
        <button className={open ? 'link-btn' : 'primary'} onClick={onDemo}>Try the demo (31 sample songs)</button>
        <a className="muted small" href="/">Already have an account? Log in</a>
      </div>
    </div>
  )
}
