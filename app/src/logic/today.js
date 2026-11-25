// Today's practice (#74): 1 new chord + 2 songs + 1 review. Picked once a day, so it doesn't change while you practice.
import { nextChordsToLearn, playableSongs, songKey } from './songs.js'
import { stageOf } from './songbook.js'

// Another song every day, the same all day.
function pickByDay(list, date, skip = 0) {
  if (list.length === 0) return null
  const n = [...date].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 100003, 7)
  return list[(n + skip) % list.length]
}

// Realistic (#76): one new chord a day, so every song uses only chords I know + that one.
// keepChord = today's chord was already practiced, don't swap it.
export function makePlan(library, knownChords, marks, date, keepChord = null) {
  const stage = (s) => stageOf(marks[songKey(s)])
  const open = library.filter((s) => stage(s) !== 'known')
  const next = nextChordsToLearn(open, knownChords)[0] || nextChordsToLearn(library, knownChords)[0]
  const chord = keepChord || next?.chord || null
  const ready = playableSongs(library, chord ? [...knownChords, chord] : knownChords)
  // Songs with the new chord first; inside each group: Learning → Want to learn → the rest.
  const groups = []
  for (const hasNew of [true, false]) {
    for (const st of ['learning', 'wish', null]) {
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
  const review = pickByDay(ready.filter((s) => stage(s) === 'known'), date)
  return {
    date,
    chord,
    songs: songs.map(songKey),
    review: review ? songKey(review) : null,
    done: [],
  }
}

// Is a saved plan still realistic? (My chords can change after it was made, or arrive later from another device.)
export function planFits(plan, library, knownChords) {
  const keys = [...plan.songs, plan.review].filter(Boolean)
  const songs = library.filter((s) => keys.includes(songKey(s)))
  return playableSongs(songs, plan.chord ? [...knownChords, plan.chord] : knownChords).length === songs.length
}

// The steps to show. Songs that left the playlist are skipped.
export function planSteps(plan, library) {
  const song = (key) => library.find((s) => songKey(s) === key)
  const steps = []
  if (plan.chord) steps.push({ id: 'chord', kind: 'chord', title: plan.chord, label: 'New chord' })
  for (const key of plan.songs) if (song(key)) steps.push({ id: 'song:' + key, kind: 'song', song: song(key), title: song(key).title, label: song(key).chords?.includes(plan.chord) ? `Play – with ${plan.chord}` : 'Play' })
  if (plan.review && song(plan.review)) steps.push({ id: 'review', kind: 'song', song: song(plan.review), title: song(plan.review).title, label: 'Review' })
  return steps
}
