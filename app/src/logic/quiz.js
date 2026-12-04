// Chord quiz (#96): a question about a chord I know. mode: 'see' = the diagram → its name · 'hear' = the sound → its name
import { chordShapes } from './diagrams.js'
import { shapeNotes } from './sound.js'

// (#217) Answers are only chords I know (Sheer) – no more extra common chords like E7 / G7 I never learned.
// The weekly "10 right in a row" challenge needs at least 5 known chords.
export const CHALLENGE_MIN = 5

// The notes of a chord without the octave ("C E G"). Two names with the same notes can't be two answers.
const notesOf = (chord) => [...new Set(shapeNotes(chordShapes(chord)[0]).map((n) => n % 12))].sort((a, b) => a - b).join(' ')

// Chords we can ask about: the ones I know that have a diagram.
export const quizChords = (knownChords) => knownChords.filter((c) => chordShapes(c).length > 0)

// Hearing needs at least 2 chords that don't sound the same.
export const canHear = (knownChords) => new Set(quizChords(knownChords).map(notesOf)).size >= 2

const FIRST_CHORDS = ['Em', 'Am', 'C', 'G', 'D', 'E', 'A', 'Dm'] // the same easy chords as songs.js

function shuffle(list, rand) {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

// { chord, options } – 2 to 4 options. last = the previous chord (not asked twice in a row).
export function makeQuestion(knownChords, mode, last = null, rand = Math.random) {
  const mine = quizChords(knownChords)
  if (mine.length === 0 || (mode === 'hear' && !canHear(knownChords))) return null
  const pool = mine.length > 1 ? mine.filter((c) => c !== last) : mine
  return withOptions(pool[Math.floor(rand() * pool.length)], mine, mode, rand)
}

// Wrong answers for one chord
function withOptions(chord, mine, mode, rand) {
  const options = [chord]
  const used = new Set([notesOf(chord)])
  for (const c of shuffle(mine, rand)) { // wrong answers = other chords I know
    if (options.length === 4) break
    if (used.has(notesOf(c))) continue
    used.add(notesOf(c))
    options.push(c)
  }
  // (#256) I know ONE chord (a beginner's first days) → the quiz had a single answer button. Only then: ONE of the first
  // easy chords joins as the wrong answer (a chord a beginner learns next) – 2 buttons side by side, like with 2 known
  // chords. From 2 known chords on it's my chords only (#217).
  if (options.length === 1) {
    for (const c of shuffle(FIRST_CHORDS, rand)) {
      if (options.length === 2) break
      if (used.has(notesOf(c)) || chordShapes(c).length === 0) continue
      used.add(notesOf(c))
      options.push(c)
    }
  }
  return { chord, options: shuffle(options, rand) }
}

// The picture / sound of a question
export const quizShape = (q) => chordShapes(q.chord)[0]

// Daily quiz (#101): a see question + a listen question, each with second-chance questions about other chords.
// Made from the date, so every device gets the same questions all day.
// yesterday = the last daily quiz, so a chord isn't the first question two days in a row.
const CHANCES = 4 // questions ready per quiz (after that they repeat)
export function makeDaily(knownChords, date, yesterday = null) {
  const mine = quizChords(knownChords).sort()
  if (mine.length === 0) return null
  const day = Math.round(Date.parse(date + 'T00:00:00Z') / 86400000)
  const questions = (mode, shift, avoid) => {
    let seed = day * 2 + (mode === 'hear' ? 1 : 0)
    const rand = () => { // repeatable "random" numbers
      seed = (seed + 0x6d2b79f5) | 0
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    const turn = mine.map((_, i) => mine[(day + shift + i) % mine.length]) // another chord every day
    const first = turn.find((c) => !avoid.includes(c)) || turn.find((c) => c !== avoid[0]) || turn[0]
    const rest = shuffle(turn.filter((c) => c !== first), rand)
    return [first, ...rest].slice(0, CHANCES).map((c) => withOptions(c, mine, mode, rand))
  }
  const see = questions('see', 0, [yesterday?.see?.[0]?.chord])
  const hear = canHear(knownChords) ? questions('hear', Math.floor(mine.length / 2), [yesterday?.hear?.[0]?.chord, see[0].chord]) : null
  return { see, hear }
}

// Where am I in today's quiz? picks = one guess per question.
export function quizState(plan, mode) {
  const list = plan.quiz[mode]
  const picks = plan.picks?.[mode] || []
  const q = (i) => list[i % list.length]
  const last = picks.length - 1
  return { q, count: picks.length, last: picks[last], solved: last >= 0 && picks[last] === q(last).chord }
}
