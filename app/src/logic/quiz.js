// Chord quiz (#96): a question about a chord I know. mode: 'see' = the diagram → its name · 'hear' = the sound → its name
import { chordShapes } from './diagrams.js'
import { shapeNotes } from './sound.js'

// Extra wrong answers for "see", when I know only a few chords
const COMMON = ['C', 'D', 'E', 'G', 'A', 'F', 'Am', 'Em', 'Dm', 'Bm', 'A7', 'E7', 'G7']

// The notes of a chord without the octave ("C E G"). Two names with the same notes can't be two answers.
const notesOf = (chord) => [...new Set(shapeNotes(chordShapes(chord)[0]).map((n) => n % 12))].sort((a, b) => a - b).join(' ')

// Chords we can ask about: the ones I know that have a diagram.
export const quizChords = (knownChords) => knownChords.filter((c) => chordShapes(c).length > 0)

// Hearing needs at least 2 chords that don't sound the same.
export const canHear = (knownChords) => new Set(quizChords(knownChords).map(notesOf)).size >= 2

function shuffle(list, rand) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// { chord, shape, options } – 2 to 4 options. last = the previous chord (not asked twice in a row).
export function makeQuestion(knownChords, mode, last = null, rand = Math.random) {
  const mine = quizChords(knownChords)
  if (mine.length === 0 || (mode === 'hear' && !canHear(knownChords))) return null
  const pool = mine.length > 1 ? mine.filter((c) => c !== last) : mine
  const chord = pool[Math.floor(rand() * pool.length)]
  const options = [chord]
  const used = new Set([notesOf(chord)])
  // Wrong answers: my chords first; common chords only for "see" (I can't know the sound of a chord I haven't learned).
  for (const c of [...shuffle(mine, rand), ...(mode === 'see' ? shuffle(COMMON, rand) : [])]) {
    if (options.length === 4) break
    if (used.has(notesOf(c))) continue
    used.add(notesOf(c))
    options.push(c)
  }
  return { chord, shape: chordShapes(chord)[0], options: shuffle(options, rand) }
}
