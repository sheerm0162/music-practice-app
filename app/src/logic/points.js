// Points and levels (#115): made from what is already saved (chords, songs, practice days, quiz rounds),
// so they count everything I did before too. Nothing new is saved.
import { stageOf } from './songbook.js'
import { missingChords, songKey } from './songs.js'

export const POINTS = { chord: 20, learningChord: 5, song: 30, learningSong: 10, day: 10, week: 25, quiz: 2 }
const LEVELS = [
  [0, 'Starter'], [100, 'Strummer'], [250, 'Chord explorer'], [500, 'Song player'], [900, 'Groove maker'],
  [1400, 'Stage ready'], [2000, 'Band leader'], [3000, 'Rockstar'],
]

export function myPoints({ knownChords, learningChords, marks, practiceDays, streakWeeks, quizBest = {} }) {
  const stages = Object.values(marks).map(stageOf)
  const parts = [
    { id: 'chords', label: 'Chords I know', count: knownChords.length, each: POINTS.chord },
    { id: 'learningChords', label: 'Chords I\'m learning', count: learningChords.length, each: POINTS.learningChord },
    { id: 'songs', label: 'Songs learned', count: stages.filter((s) => s === 'known').length, each: POINTS.song },
    { id: 'learningSongs', label: 'Songs I\'m learning', count: stages.filter((s) => s === 'learning').length, each: POINTS.learningSong },
    { id: 'days', label: 'Practice days', count: practiceDays.length, each: POINTS.day },
    { id: 'weeks', label: 'Weeks in my streak', count: streakWeeks, each: POINTS.week },
    { id: 'quiz', label: 'Best quiz rounds (right answers)', count: (quizBest.seeRound || 0) + (quizBest.hearRound || 0), each: POINTS.quiz },
  ].map((p) => ({ ...p, points: p.count * p.each }))
  const total = parts.reduce((sum, p) => sum + p.points, 0)
  let n = 0
  while (n + 1 < LEVELS.length && total >= LEVELS[n + 1][0]) n++
  const [from, name] = LEVELS[n]
  const next = LEVELS[n + 1]
  return {
    total, parts, level: n + 1, name,
    nextName: next?.[1] || null,
    toNext: next ? next[0] - total : 0,
    percent: next ? ((total - from) / (next[0] - from)) * 100 : 100,
  }
}

// Progress per song in my songbook: learned = 100%, else the share of its chords I know.
export function songProgress(library, marks, knownChords) {
  const order = { learning: 0, wish: 1, known: 2 }
  return library
    .map((song) => ({ song, stage: stageOf(marks[songKey(song)]) }))
    .filter((x) => x.stage)
    .map((x) => {
      const total = x.song.chords?.length || 0
      const know = total - (missingChords(x.song, knownChords)?.length ?? total)
      return { ...x, know, total, percent: x.stage === 'known' ? 100 : total ? Math.round((know / total) * 100) : 0 }
    })
    .sort((a, b) => order[a.stage] - order[b.stage] || b.percent - a.percent)
}
