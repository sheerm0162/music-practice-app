import { useState, useEffect } from 'react'
import { library } from './data.js'
import Home from './pages/Home.jsx'
import MyChords from './pages/MyChords.jsx'
import './App.css'

// Read saved chords from the browser's storage (empty list if nothing saved).
function loadKnownChords() {
  try {
    return JSON.parse(localStorage.getItem('knownChords')) || []
  } catch {
    return []
  }
}

// The main component: remembers which page is open and the user's data.
function App() {
  const [page, setPage] = useState('home')
  const [knownChords, setKnownChords] = useState(loadKnownChords)

  // Every time the chords change, save them in the browser.
  useEffect(() => {
    try {
      localStorage.setItem('knownChords', JSON.stringify(knownChords))
    } catch {
      // Storage blocked (e.g. private window) – the app still works, just won't remember.
    }
  }, [knownChords])

  const goHome = () => setPage('home')

  if (page === 'home') {
    return (
      <Home
        library={library}
        knownChords={knownChords}
        streakDays={0}
        weekMinutes={0}
        weekGoal={90}
        goTo={setPage}
      />
    )
  }

  if (page === 'chords') {
    return (
      <MyChords
        library={library}
        knownChords={knownChords}
        setKnownChords={setKnownChords}
        goBack={goHome}
      />
    )
  }

  // Pages we haven't built yet.
  return (
    <div className="page">
      <button className="back" onClick={goHome}>← Back</button>
      <h2>Coming soon: {page}</h2>
    </div>
  )
}

export default App
