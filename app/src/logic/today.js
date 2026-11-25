// Today's practice (#74): 1 new chord + 2 songs + 1 review. Picked once a day, so it doesn't change while you practice.
import { nextChordsToLearn, playableSongs, songKey } from './songs.js'
import { stageOf } from './songbook.js'

// Another song every day, the same all day.
function pickByDay(list, date, skip = 0) {
  if (list.length === 0) return null
  const n = [...date].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 100003, 7)
  return list[(n + skip) % list.length]
}

export function makePlan(library, knownChords, marks, date) {
  const stage = (s) => stageOf(marks[songKey(s)])
  const learning = library.filter((s) => s.chords && stage(s) === 'learning')
  const fresh = playableSongs(library, knownChords).filter((s) => !['known', 'learning'].includes(stage(s)))
  const known = library.filter((s) => stage(s) === 'known')
  const songs = []
  for (const list of [learning, learning, fresh, fresh]) {
    if (songs.length === 2) break
    const s = pickByDay(list.filter((x) => !songs.includes(x)), date)
    if (s) songs.push(s)
  }
  const review = pickByDay(known, date)
  return {
    date,
    chord: nextChordsToLearn(library, knownChords)[0]?.chord || null,
    songs: songs.map(songKey),
    review: review ? songKey(review) : null,
    done: [],
  }
}

// The steps to show. Songs that left the playlist are skipped.
export function planSteps(plan, library) {
  const song = (key) => library.find((s) => songKey(s) === key)
  const steps = []
  if (plan.chord) steps.push({ id: 'chord', kind: 'chord', title: plan.chord, label: 'New chord' })
  for (const key of plan.songs) if (song(key)) steps.push({ id: 'song:' + key, kind: 'song', song: song(key), title: song(key).title, label: 'Play' })
  if (plan.review && song(plan.review)) steps.push({ id: 'review', kind: 'song', song: song(plan.review), title: song(plan.review).title, label: 'Review' })
  return steps
}
