// My Chords screen: tap a chord to mark that you know it (tap again to unmark).

// Beginner chords shown first, in this order.
const BASIC = ['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'F']

export default function MyChords({ library, knownChords, setKnownChords, goBack }) {
  // Every chord that appears in our songs.
  const allChords = [...new Set(library.flatMap((s) => s.chords || []))]
  const basic = BASIC.filter((c) => allChords.includes(c))
  const more = allChords.filter((c) => !BASIC.includes(c)).sort()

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

      <h3>More chords</h3>
      <ChordGrid chords={more} />
    </div>
  )
}
