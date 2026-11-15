// My Chords screen: tap a chord to mark that you know it (tap again to unmark).

// Beginner chords shown first, in this order.
const BASIC = ['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'F']

export default function MyChords({ library, knownChords, setKnownChords, goBack }) {
  // Every chord that appears in our songs, and how many songs use it.
  const uses = new Map()
  for (const song of library) for (const c of song.chords || []) uses.set(c, (uses.get(c) || 0) + 1)
  const allChords = [...uses.keys()]
  const basic = BASIC.filter((c) => allChords.includes(c))
  // Most-used chords first – the most useful ones to learn.
  const more = allChords.filter((c) => !BASIC.includes(c)).sort((a, b) => uses.get(b) - uses.get(a))

  function toggle(chord) {
    if (knownChords.includes(chord)) {
      setKnownChords(knownChords.filter((c) => c !== chord))
    } else {
      setKnownChords([...knownChords, chord])
    }
  }

  function ChordGrid({ chords }) {
    return (
      <div className="chord-grid">
        {chords.map((c) => (
          <button
            key={c}
            className={knownChords.includes(c) ? 'chord known' : 'chord'}
            onClick={() => toggle(c)}
          >
            {c}
          </button>
        ))}
      </div>
    )
  }

  return (
    <div className="page">
      <button className="back" onClick={goBack}>← Back</button>
      <h2>✋ My Chords</h2>
      <p className="muted">You know {knownChords.length} chords. Tap the ones you can play.</p>

      <h3>Basic chords</h3>
      <ChordGrid chords={basic} />

      <h3>More chords · most used in your songs first</h3>
      <ChordGrid chords={more} />
    </div>
  )
}
