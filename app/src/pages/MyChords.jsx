import Icon from '../components/Icon.jsx'
import { useState } from 'react'
import { ROOTS, rootLabel, groupChords, searchChords } from '../logic/chordGroups.js'
import { nextChordsToLearn } from '../logic/songs.js'
import Hero from '../components/Hero.jsx'
import { Neck } from '../components/Art.jsx'
import QuizPair from '../components/QuizPair.jsx'
import ChordStage from '../components/ChordStage.jsx'
import ChordDiagram from '../components/ChordDiagram.jsx'

// My Chords screen: tap a chord to see how to play it,
// or switch to "Learning" / "I know" and tap a chord to mark it (tap again to unmark).
// Chords are grouped by letter – one letter open at a time (#69).

const SEARCH_MAX = 24

// A grid of chord buttons (outside MyChords so it isn't re-created on every render).
function ChordGrid({ chords, knownChords, learningChords, shown, onTap }) {
  return (
    <div className="chord-grid">
      {chords.map((c) => (
        <button
          key={c}
          className={(knownChords.includes(c) ? 'chord known' : learningChords.includes(c) ? 'chord learning' : 'chord') + (shown === c ? ' shown' : '')}
          onClick={() => onTap(c)}
        >
          {c}
        </button>
      ))}
    </div>
  )
}

export default function MyChords({ library, marks, knownChords, learningChords, setChordStage, goTo, goBack }) {
  const [mode, setMode] = useState('see') // 'see' = tap shows the diagram (default) · 'learning' / 'known' = tap marks the chord
  const [shown, setShown] = useState(null) // chord whose diagram is open

  const [letter, setLetter] = useState('C')
  const [search, setSearch] = useState('')
  const [showAll, setShowAll] = useState(false) // "All chords" is closed at first (#124)

  // Every chord in our songs (+ the ones I marked), the most used first.
  const uses = new Map([...knownChords, ...learningChords].map((c) => [c, 0]))
  for (const song of library) for (const c of song.chords || []) uses.set(c, (uses.get(c) || 0) + 1)
  const allChords = [...uses.keys()].sort((a, b) => uses.get(b) - uses.get(a))
  const groups = groupChords(allChords)
  const letters = groups.get('Other').more.length > 0 ? [...ROOTS, 'Other'] : ROOTS
  const chordsOf = (root) => Object.values(groups.get(root)).flat()
  const open = groups.get(letter)
  const found = search.trim() ? searchChords(allChords, search) : null
  // Picked once when the page opens, so a chord doesn't jump away when you mark it.
  const [useful] = useState(() => allChords.filter((c) => !knownChords.includes(c) && !learningChords.includes(c)).slice(0, 8))

  const stageOf = (c) => (knownChords.includes(c) ? 'known' : learningChords.includes(c) ? 'learning' : null)

  function onTap(chord) {
    if (mode === 'see') return setShown(shown === chord ? null : chord)
    setChordStage(chord, stageOf(chord) === mode ? null : mode)
  }

  // My chords on top: a tap always shows the diagram (so a chord isn't un-marked by mistake).
  function showKnown(chord) {
    const opening = !(mode === 'see' && shown === chord)
    setShown(opening ? chord : null)
    setMode('see')
    // The diagram opens lower on the page → bring it into view
    if (opening) setTimeout(() => document.querySelector('.diagram-sticky')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  }

  const nextOne = nextChordsToLearn(library, knownChords, marks, learningChords)[0]?.chord || allChords.find((c) => !stageOf(c))
  const grid = { knownChords, learningChords, shown: mode === 'see' ? shown : null, onTap }

  return (
    <div className="page">
      <Hero tone="chords" kicker="My Chords" title={`${knownChords.length} ${knownChords.length === 1 ? 'chord' : 'chords'} I know`}
        sub={nextOne ? `${knownChords.length ? 'Next one' : 'Your first chord'}: ${nextOne}` : undefined} art={<Neck />}>
        {/* All my chords, small (tap = see how to play it) */}
        {knownChords.length > 0 && <span className="known-hint">Tap a chord to see how to play it</span>}
        {knownChords.length > 0 && (
          <div className="chip-row known-row">
            {[...knownChords].sort((a, b) => a.localeCompare(b)).map((c) => (
              <button key={c} className={'chip known-chip' + (mode === 'see' && shown === c ? ' shown' : '')}
                onClick={() => showKnown(c)}>{c}</button>
            ))}
          </div>
        )}
        {learningChords.length > 0 && (
          <>
            <span className="card-kicker learning-title">Learning</span>
            <div className="chip-row known-row">
              {learningChords.map((c) => (
                <button key={c} className={'chip known-chip learning-chip' + (mode === 'see' && shown === c ? ' shown' : '')}
                  onClick={() => showKnown(c)}>{c}</button>
              ))}
            </div>
          </>
        )}
      </Hero>

      <QuizPair goTo={goTo} from="chords" />

      <div className="filters tap-mode">
        <span className="muted">Tap:</span>
        <button className={mode === 'see' ? 'filter active' : 'filter'} onClick={() => setMode('see')}>How to play</button>
        <button className={mode === 'learning' ? 'filter active' : 'filter'} onClick={() => setMode('learning')}>Learning</button>
        <button className={mode === 'known' ? 'filter active' : 'filter'} onClick={() => setMode('known')}>I know</button>
      </div>

      {/* Stays at the top while scrolling, so you see the diagram of the chord you tapped */}
      {mode === 'see' && shown && (
        <div className="diagram-sticky">
          <ChordDiagram key={shown} chord={shown} />
          <ChordStage chord={shown} stage={stageOf(shown)} setChordStage={setChordStage} />
          <button className="link-btn" onClick={() => setShown(null)}>Close</button>
        </div>
      )}

      <input className="search" placeholder="Search a chord (e.g. Bm7)" aria-label="Search a chord" autoCapitalize="off" autoCorrect="off"
        value={search} onChange={(e) => setSearch(e.target.value)} />

      {found ? (
        <>
          <ChordGrid chords={found.slice(0, SEARCH_MAX)} {...grid} />
          {found.length === 0 && <p className="muted">No chord like this in your songs.</p>}
          {found.length > SEARCH_MAX && <p className="muted small">+{found.length - SEARCH_MAX} more – type more letters.</p>}
        </>
      ) : (
        <>
          {useful.length > 0 && (
            <>
              <h3>Most useful to learn next</h3>
              <ChordGrid chords={useful} {...grid} />
            </>
          )}

          <button className="all-chords-btn" aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
            <span><b>All chords</b><span className="muted"> · {allChords.length} in your songs, by letter</span></span>
            <Icon name="right" size={18} className={showAll ? 'turned' : ''} />
          </button>
          {showAll && (
            <>
              {/* Only letters that have chords in my songs */}
              <div className="letter-grid">
                {letters.filter((r) => chordsOf(r).length > 0).map((r) => (
                  <button key={r} className={r === letter ? 'letter active' : 'letter'} aria-pressed={r === letter} onClick={() => setLetter(r)}>
                    {rootLabel(r)}
                  </button>
                ))}
              </div>
              {/* key = a new letter starts with its groups closed */}
              <div className="letter-groups" key={letter}>
                {open.basic.length > 0 && <ChordGrid chords={open.basic} {...grid} />}
                <ChordGroup title="More" chords={open.more} startOpen={open.basic.length === 0} grid={grid} />
                <ChordGroup title="With another bass note (like C/G)" chords={open.bass} grid={grid} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  )
}

// A closed group: tap the title to open it.
function ChordGroup({ title, chords, startOpen = false, grid }) {
  const [isOpen, setIsOpen] = useState(startOpen)
  if (chords.length === 0) return null
  return (
    <>
      <button className="group-title" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
        <span>{title} · {chords.length}</span> <Icon name="right" size={16} className={isOpen ? 'turned' : ''} />
      </button>
      {isOpen && <ChordGrid chords={chords} {...grid} />}
    </>
  )
}
