import { playableSongs } from '../logic/songs.js'

// Home screen: streak + 4 menu buttons with live numbers.
export default function Home({ library, knownChords, streakDays, weekMinutes, weekGoal, goTo }) {
  const withChords = library.filter((s) => s.chords)
  const canPlay = playableSongs(library, knownChords).length
  const notYet = withChords.length - canPlay

  return (
    <div className="page">
      <header className="home-header">
        <h1>🎸 My Practice</h1>
        <span className="streak">🔥 {streakDays} days</span>
      </header>

      <button className="menu-card" onClick={() => goTo('playlist')}>
        <span className="menu-title">🎵 My Playlist</span>
        <span className="menu-sub">{canPlay} can play · {notYet} not yet</span>
      </button>

      <button className="menu-card" onClick={() => goTo('chords')}>
        <span className="menu-title">✋ My Chords</span>
        <span className="menu-sub">You know {knownChords.length} chords</span>
      </button>

      <button className="menu-card" onClick={() => goTo('practice')}>
        <span className="menu-title">🎯 Practice</span>
        <span className="menu-sub">Find your next song</span>
      </button>

      <button className="menu-card" onClick={() => goTo('progress')}>
        <span className="menu-title">📈 My Progress</span>
        <span className="menu-sub">This week: {weekMinutes} / {weekGoal} min</span>
      </button>
    </div>
  )
}
