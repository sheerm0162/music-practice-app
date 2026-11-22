// Bottom tab bar (replaces the "← Back" buttons on the main pages).
const TABS = [
  { id: 'home', icon: '🏠', label: 'Home' },
  { id: 'playlist', icon: '🎵', label: 'Playlist' },
  { id: 'practice', icon: '🎯', label: 'Practice' },
  { id: 'chords', icon: '✋', label: 'Chords' },
  { id: 'profile', icon: '👤', label: 'Profile' },
]

export default function TabBar({ tab, goTo }) {
  return (
    <nav className="tab-bar">
      {TABS.map((t) => (
        <button key={t.id} className={tab === t.id ? 'tab active' : 'tab'} onClick={() => { goTo(t.id); window.scrollTo(0, 0) }} aria-current={tab === t.id ? 'page' : undefined}>
          <span className="tab-icon">{t.icon}</span>
          <span className="tab-label">{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
