// Today's practice (#74): 1 new chord + 2 new songs + the daily quiz (#96). Picked once a day, so it doesn't change while you practice.
import { nextChordsToLearn, playableSongs, songKey, isStarted } from './songs.js'
import { makeDaily } from './quiz.js'
import { stageOf } from './songbook.js'

const PLAN_VERSION = 4 // a plan made by older rules is made again

// Another song every day, the same all day.
function pickByDay(list, date, skip = 0) {
  if (list.length === 0) return null
  const n = [...date].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 100003, 7)
  return list[(n + skip) % list.length]
}

// Realistic (#76): one new chord a day, so every song uses only chords I know + that one.
// last = the plan before this one: today's quiz stays the same, yesterday's chords aren't asked again (#99).
// keepChord = today's chord was already practiced, don't swap it.
export function makePlan(library, knownChords, marks, date, keepChord = null, last = null) {
  const sameDay = last?.date === date
  const stage = (s) => stageOf(marks[songKey(s)])
  const next = nextChordsToLearn(library, knownChords, marks)[0]
  const chord = keepChord || next?.chord || null
  const ready = playableSongs(library, chord ? [...knownChords, chord] : knownChords).filter((s) => !isStarted(marks, s))
  // New songs only (#95): wishlist + the new chord → wishlist → the new chord → the rest.
  const groups = []
  for (const st of ['wish', null]) {
    for (const hasNew of [true, false]) {
      groups.push(ready.filter((s) => s.chords.includes(chord) === hasNew && stage(s) === st))
    }
  }
  const songs = []
  for (const list of groups) {
    while (songs.length < 2) {
      const s = pickByDay(list.filter((x) => !songs.includes(x)), date)
      if (!s) break
      songs.push(s)
    }
  }
  return {
    v: PLAN_VERSION,
    date,
    chord,
    songs: songs.map(songKey),
    quiz: (sameDay && last.quiz?.see && last.quiz) || makeDaily(knownChords, date, sameDay ? null : last?.quiz),
    picks: (sameDay && last.picks) || {}, // my quiz guesses: { see: ['G', 'C'], hear: [] }
    done: [],
  }
}

// Is a saved plan still realistic? (My chords can change after it was made, or arrive later from another device.)
export function planFits(plan, library, knownChords) {
  if (plan.v !== PLAN_VERSION) return false
  const songs = library.filter((s) => plan.songs.includes(songKey(s)))
  return playableSongs(songs, plan.chord ? [...knownChords, plan.chord] : knownChords).length === songs.length
}

// The steps to show. Songs that left the playlist are skipped.
export function planSteps(plan, library) {
  const song = (key) => library.find((s) => songKey(s) === key)
  const steps = []
  if (plan.chord) steps.push({ id: 'chord', kind: 'chord', title: plan.chord, label: 'New chord' })
  for (const key of plan.songs) if (song(key)) steps.push({ id: 'song:' + key, kind: 'song', song: song(key), title: song(key).title, label: song(key).chords?.includes(plan.chord) ? `Play – with ${plan.chord}` : 'Play' })
  if (plan.quiz) steps.push({ id: 'quiz', kind: 'quiz', title: plan.quiz.hear ? '1 by look, 1 by ear' : '1 by look', label: 'Daily quiz' })
  return steps
}
