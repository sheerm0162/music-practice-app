// Short theory for a chord (#108): its notes, how it differs from a chord next to it, and why.
// Everything is worked out from the rules below (no texts per chord), so it fits every root.
const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']
const PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

// Steps of a chord: [which letter from the root, how many frets above the root]
const P = {
  R: [1, 0], b2: [9, 13], 2: [9, 14], '#2': [9, 15], m3: [3, 3], 3: [3, 4], 4: [4, 5], b5: [5, 6], 5: [5, 7], '#5': [5, 8],
  6: [6, 9], d7: [7, 9], b7: [7, 10], 7: [7, 11], 11: [11, 17], 13: [13, 21], s2: [2, 2],
}
const ROLE = {
  R: 'root', b2: 'low 9th', 2: '9th', '#2': 'high 9th', m3: 'minor 3rd', 3: 'major 3rd', 4: '4th', b5: 'low 5th', 5: '5th', '#5': 'high 5th',
  6: '6th', d7: 'very low 7th', b7: '7th', 7: 'major 7th', 11: '11th', 13: '13th', s2: '2nd',
}

const SAD = 'In a minor chord the 3rd is 3 frets above the root instead of 4. This small step makes it sound darker and sadder.'
const PULL = 'The 7th makes tension: the chord wants to move on.'
// ending → steps, the chord we compare it to, its name and why it sounds like that
const TYPES = {
  '': ['R 3 5', 'm', 'major', 'In a major chord the 3rd is 4 frets above the root. This wide step makes it sound bright and happy. Lower it by 1 fret and the chord becomes minor.'],
  m: ['R m3 5', '', 'minor', SAD],
  5: ['R 5', '', 'power chord', 'There is no 3rd, so it is not major and not minor. That strong, open sound is why rock songs use it.'],
  7: ['R 3 5 b7', '', 'seventh', PULL],
  m7: ['R m3 5 b7', 'm', 'minor seventh', 'The 7th makes the minor chord softer and smoother.'],
  maj7: ['R 3 5 7', '7', 'major seventh', 'The 7th is only 1 fret below the root. They rub a little, and it sounds dreamy.'],
  mmaj7: ['R m3 5 7', 'm7', 'minor with a major 7th', 'The 7th is only 1 fret below the root, so it sounds mysterious.'],
  6: ['R 3 5 6', '', 'sixth', 'The extra 6th makes the major chord warmer, without the tension of a 7th.'],
  m6: ['R m3 5 6', 'm', 'minor sixth', 'The extra 6th makes the minor chord a little mysterious.'],
  sus4: ['R 4 5', '', 'suspended 4', 'The 3rd is replaced by the 4th, so it is not major and not minor. It sounds like it is waiting to go back to the 3rd.'],
  sus2: ['R s2 5', '', 'suspended 2', 'The 3rd is replaced by the 2nd, so it is not major and not minor. It sounds open.'],
  '7sus4': ['R 4 5 b7', '7', 'seventh suspended 4', 'The 4th takes the place of the 3rd. It waits to go back to the normal seventh chord.'],
  dim: ['R m3 b5', 'm', 'diminished', 'The 5th is 1 fret lower too. Nothing feels stable, so it sounds tense.'],
  dim7: ['R m3 b5 d7', 'dim', 'diminished seventh', 'All its notes are 3 frets apart. Nothing feels like home, so it sounds very tense.'],
  m7b5: ['R m3 b5 b7', 'm7', 'minor seventh with a low 5th', 'Only the 5th goes down by 1 fret. It sounds unstable and leads to another chord.'],
  aug: ['R 3 #5', '', 'augmented', 'The 5th goes up by 1 fret. All its notes are 4 frets apart, so it sounds strange and wants to move.'],
  add9: ['R 3 5 2', '', 'added 9', 'The 9th is the note after the root, one octave up. It adds a soft color and no tension.'],
  madd9: ['R m3 5 2', 'm', 'minor added 9', 'The 9th is the note after the root, one octave up. It adds a soft color.'],
  9: ['R 3 5 b7 2', '7', 'ninth', 'A seventh chord with one more note on top. It sounds richer and funkier.'],
  m9: ['R m3 5 b7 2', 'm7', 'minor ninth', 'A minor seventh with one more note on top. It sounds smooth.'],
  maj9: ['R 3 5 7 2', 'maj7', 'major ninth', 'A major seventh with one more note on top. It sounds dreamy and wide.'],
  '7b9': ['R 3 5 b7 b2', '7', 'seventh with a low 9th', 'The low 9th rubs against the root, so it pulls even more to the next chord.'],
  '7#9': ['R 3 5 b7 #2', '7', 'seventh with a high 9th', 'The high 9th sounds like a minor 3rd, so you hear major and minor together.'],
  '7#5': ['R 3 #5 b7', '7', 'seventh with a high 5th', 'The 5th goes up by 1 fret, which makes the tension bigger.'],
  13: ['R 3 5 b7 2 13', '9', 'thirteenth', 'A ninth chord with a 13th on top. Guitarists leave out some of the notes.'],
  11: ['R 3 5 b7 2 11', '9', 'eleventh', 'A ninth chord with an 11th on top. Guitarists leave out some of the notes.'],
  m11: ['R m3 5 b7 2 11', 'm9', 'minor eleventh', 'A minor ninth with an 11th on top. Guitarists leave out some of the notes.'],
}
// Other ways to write the same ending
const SAME = { maj: '', M: '', min: 'm', M7: 'maj7', M9: 'maj9', 4: 'sus4', sus: 'sus4', 2: 'sus2', '7sus': '7sus4', '°': 'dim', '+': 'aug', '5+': 'aug', '7+5': '7#5', '+7': '7#5', mb5: 'dim', 'm7-5': 'm7b5', 'm#7': 'mmaj7', add2: 'add9', '7sus2': null }

const mod = (n) => ((n % 12) + 12) % 12
export const notePitch = (note) => mod(PITCH[note[0]] + (note[1] === '#' ? 1 : note[1] === 'b' ? -1 : 0))
const pitchOf = (note) => mod(PITCH[note[0]] + (note[1] === '#' ? 1 : note[1] === 'b' ? -1 : 0))

// The note of one step with its right letter: D + minor 3rd = F (not E#)
function noteName(root, [degree, frets]) {
  const letter = LETTERS[(LETTERS.indexOf(root[0]) + degree - 1) % 7]
  const pitch = mod(pitchOf(root) + frets)
  let diff = mod(pitch - PITCH[letter])
  if (diff > 6) diff -= 12
  if (diff === 0) return letter
  if (diff === 1) return letter + '#'
  if (diff === -1) return letter + 'b'
  // E.g. a double flat → the everyday name
  return ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'][pitch]
}

function read(name) {
  const m = name.trim().match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/)
  if (!m) return null
  const type = Object.hasOwn(SAME, m[2]) && !(m[2] in TYPES) ? SAME[m[2]] : m[2]
  if (type === null || !TYPES[type]) return null
  return { root: m[1], type, bass: m[3] }
}

const notesOf = (root, type) => TYPES[type][0].split(' ').map((s) => ({ step: s, note: noteName(root, P[s]), role: ROLE[s], frets: P[s][1] }))

// chord label → { title, notes, other, change, why, bass } or null (a rare chord we have no text for)
export function chordTheory(label) {
  // Two names ("A# / Bb") → the one that is easier to read
  const all = label.split(' / ').map(read).filter(Boolean)
  if (all.length === 0) return null
  const marks = (c) => notesOf(c.root, c.type).map((n) => n.note).join('').replace(/[A-G]/g, '').length
  const { root, type, bass } = all.sort((a, b) => marks(a) - marks(b))[0]
  const [, otherType, name, why] = TYPES[type]
  const notes = notesOf(root, type)
  const otherNotes = notesOf(root, otherType)
  const main = root + type
  const other = root + otherType

  const added = notes.filter((n) => !otherNotes.some((o) => o.step === n.step))
  const gone = otherNotes.filter((o) => !notes.some((n) => n.step === o.step))
  const fret = (k) => `${Math.abs(k)} ${Math.abs(k) === 1 ? 'fret' : 'frets'} ${k < 0 ? 'lower' : 'higher'}`
  let change
  if (gone.length === 0) change = `${main} is ${other} + ${added.map((n) => `${n.note} (${n.role})`).join(' + ')}.`
  else if (added.length === 0) change = `${main} is ${other} without ${gone.map((n) => `${n.note} (the ${n.role})`).join(', ')}.`
  else if (gone.length === 1 && added.length === 1) change = `From ${other} to ${main} only one note changes: ${gone[0].note} → ${added[0].note}, ${fret(added[0].frets - gone[0].frets)}.`
  else change = `From ${other} to ${main}: ${gone.map((n) => n.note).join(', ')} → ${added.map((n) => n.note).join(', ')}.`

  // A seventh chord pulls to the chord 5 frets up (D7 → G)
  const pull = ['7', '9', '13', '7b9', '7#5', '7sus4'].includes(type) ? ` ${main} often goes to ${noteName(root, P[4])}.` : ''
  let bassText
  if (bass) {
    const inside = notes.some((n) => pitchOf(n.note) === pitchOf(bass))
    bassText = `/${bass} means: play ${main} with ${bass} as the lowest note. ${inside ? `${bass} is already in the chord, so only the order changes.` : `${bass} is not in ${main}, so it adds a new color.`}`
  }
  return { main, name, notes, other, change, why: why + pull, bass: bassText }
}
