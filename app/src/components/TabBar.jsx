// Bottom tab bar (replaces the "← Back" buttons on the main pages). Line icons (new look #42).
const ICONS = {
  home: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  playlist: (
    <>
      <path d="M9 18V6l10-2v12" />
      <circle cx="6.5" cy="18" r="2.5" />
      <circle cx="16.5" cy="16" r="2.5" />
    </>
  ),
  practice: (
    <>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="0.8" fill="currentColor" />
    </>
  ),
  // a small chord diagram: strings + frets + 2 finger dots
  chords: (
    <>
      <rect x="5" y="4" width="14" height="16" rx="2" />
      <path d="M9.7 4v16M14.3 4v16M5 9.3h14M5 14.6h14" />
      <circle cx="9.7" cy="12" r="1.6" fill="currentColor" />
      <circle cx="14.3" cy="17.3" r="1.6" fill="currentColor" />
    </>
  ),
  profile: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="10" r="3" />
      <path d="M6.5 18.2c1.3-2 3.2-3 5.5-3s4.2 1 5.5 3" />
    </>
  ),
}

const TABS = [
  { id: 'home', label: 'Home' },
  { id: 'playlist', label: 'Playlist' },
  { id: 'practice', label: 'Practice' },
  { id: 'chords', label: 'Chords' },
  { id: 'profile', label: 'Profile' },
]

export default function TabBar({ tab, goTo }) {
  return (
    <nav className="tab-bar">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={tab === t.id ? 'tab active' : 'tab'}
          onClick={() => {
            goTo(t.id)
            window.scrollTo(0, 0)
          }}
          aria-current={tab === t.id ? 'page' : undefined}
        >
          <svg className="tab-icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {ICONS[t.id]}
          </svg>
          <span className="tab-label">{t.label}</span>
        </button>
      ))}
    </nav>
  )
}
