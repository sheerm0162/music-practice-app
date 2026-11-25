// Chords grouped by their first letter, so the Chords page isn't one long list (#69).
// 12 letters; a chord with two names ("A#m / Bbm") sits under its sharp name.
export const ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const ROOT_LABELS = { 'C#': 'C# / Db', 'D#': 'D# / Eb', 'F#': 'F# / Gb', 'G#': 'G# / Ab', 'A#': 'A# / Bb' }
const BASIC_TYPES = new Set(['', 'm', '7', 'm7', 'maj7'])

export const rootLabel = (root) => ROOT_LABELS[root] || root

// "F#m/D / Gbm/D" → { root: 'F#', kind: 'bass' }
export function chordInfo(chord) {
  const m = chord.split(' / ')[0].match(/^([A-G]#?)([^/]*)(\/[A-G][#b]?)?/)
  if (!m || !ROOTS.includes(m[1])) return { root: 'Other', kind: 'more' }
  return { root: m[1], kind: m[3] ? 'bass' : BASIC_TYPES.has(m[2]) ? 'basic' : 'more' }
}

// chords (already sorted: most used first) → Map: root → { basic, more, bass }
export function groupChords(chords) {
  const groups = new Map([...ROOTS, 'Other'].map((r) => [r, { basic: [], more: [], bass: [] }]))
  for (const c of chords) {
    const { root, kind } = chordInfo(c)
    groups.get(root)[kind].push(c)
  }
  return groups
}

// Search by either name, from the start: "bbm" finds "A#m / Bbm".
export function searchChords(chords, text) {
  const q = text.trim().toLowerCase()
  const names = (c) => c.toLowerCase().split(' / ')
  return chords
    .filter((c) => names(c).some((n) => n.startsWith(q)))
    .sort((a, b) => names(b).includes(q) - names(a).includes(q)) // the exact chord first
}
