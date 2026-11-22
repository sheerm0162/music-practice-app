import { playableSongs } from '../logic/songs.js'
import { playableWithCapo } from '../logic/capo.js'
import { useCapoSetting } from '../settings.js'

// Home screen: streak + 4 menu buttons with live numbers + 👤 My Profile.
export default function Home({ library, knownChords, streakWeeks, weekDays, weekGoal, goTo }) {
  const withChords = library.filter((s) => s.chords)
  const canPlay = playableSongs(library, knownChords).length
  const { useCapo } = useCapoSetting()
  const withCapo = useCapo ? playableWithCapo(library, knownChords).length : 0 // playable only with a capo (v0.4)
  const notYet = withChords.length - canPlay - withCapo
  const noChords = library.length - withChords.length // songs we couldn't find chords for

  return (
    <div className="page">
      <header className="home-header">
        <h1>🎸 My Practice</h1>
        <div className="row">
          <span className="streak">🔥 {streakWeeks} {streakWeeks === 1 ? 'week' : 'weeks'}</span>
          <button className="profile-btn" onClick={() => goTo('profile')} title="My Profile" aria-label="My Profile">👤</button>
        </div>
      </header>

      <button className="menu-card" onClick={() => goTo('playlist')}>
        <span className="menu-title">🎵 My Playlist</span>
        <span className="menu-sub">{library.length} songs uploaded</span>
        <span className="menu-sub">{canPlay} can play{withCapo > 0 && ` + ${withCapo} with capo`} · {notYet} not yet · {noChords} no chords found</span>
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
        <span className="menu-sub">This week: {weekDays} / {weekGoal} days</span>
      </button>

    </div>
  )
}
