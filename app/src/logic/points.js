// Points and levels (#115): made from what is already saved (chords, songs, practice days, quiz rounds),
// so they count everything I did before too. Nothing new is saved.
import { stageOf } from './songbook.js'
import { missingChords, songKey } from './songs.js'

export const POINTS = { chord: 20, learningChord: 5, day: 10, week: 25, quiz: 2, funPerfect: 10 }
// (#202) Points v2 – like Duolingo (a review gives less than new work) and Yousician (quality counts):
// a daily quiz answer is quick → 3, real playing → 10, today's song → by how hard it is. Songs I learn → by how hard too.
const BY_LEVEL = (easy, medium, hard) => ({ easy, medium, hard })
export const SONG_POINTS = { learning: BY_LEVEL(10, 15, 20), known: BY_LEVEL(30, 45, 60) } // unknown level = easy (= the old 10 / 30)
const SONG_STEP = BY_LEVEL(10, 15, 20)
export function stepPoints(step) {
  if (step.kind === 'quiz') return 3
  if (step.kind === 'challenge') return 30 // (#214) weekly "10 in a row" – a lot of points
  if (step.kind === 'chord' || step.kind === 'changes' || step.kind === 'rhythm') return 10 // rhythm = strumming / picking (#203)
  if (step.kind === 'song') return SONG_STEP[step.song?.difficulty] || SONG_STEP.easy
  return 0 // picking this week's songs
}
const LEVELS = [
  [0, 'Starter'], [100, 'Strummer'], [250, 'Chord explorer'], [500, 'Song player'], [900, 'Groove maker'],
  [1400, 'Stage ready'], [2000, 'Band leader'], [3000, 'Rockstar'],
]

// pointsLog (#202) = { "2026-12-02": { steps: 23, fun: ['see'] } } – today's steps + perfect for-fun quiz rounds, saved per day
export function myPoints({ knownChords, learningChords, marks, practiceDays, streakWeeks, quizBest = {}, pointsLog = {}, library = [] }) {
  const level = {}
  for (const s of library) level[songKey(s)] = s.difficulty
  const songs = (stage) => Object.entries(marks).filter(([, m]) => stageOf(m) === stage)
  const songPoints = (stage) => songs(stage).reduce((sum, [k]) => sum + (SONG_POINTS[stage][level[k]] || SONG_POINTS[stage].easy), 0)
  const days = Object.values(pointsLog)
  const part = (id, label, count, each, points = count * each) => ({ id, label, count, each, points })
  const parts = [
    part('steps', 'Daily steps', days.filter((d) => d.steps > 0).length, '3–20', days.reduce((sum, d) => sum + (d.steps || 0), 0)),
    part('days', 'Practice days', practiceDays.length, POINTS.day),
    part('weeks', 'Weeks in my streak', streakWeeks, POINTS.week),
    part('chords', 'Chords I know', knownChords.length, POINTS.chord),
    part('learningChords', 'Chords I\'m learning', learningChords.length, POINTS.learningChord),
    part('songs', 'Songs learned', songs('known').length, '30–60', songPoints('known')),
    part('learningSongs', 'Songs I\'m learning', songs('learning').length, '10–20', songPoints('learning')),
    part('fun', 'Perfect quiz rounds (10/10)', days.reduce((sum, d) => sum + (d.fun?.length || 0), 0), POINTS.funPerfect),
    // before #202: 2 points per right answer in my best rounds – kept so nobody loses points
    part('quiz', 'Best quiz rounds (old)', (quizBest.seeRound || 0) + (quizBest.hearRound || 0), POINTS.quiz),
  ].filter((p) => p.points > 0 || ['steps', 'days', 'songs'].includes(p.id))
  const total = parts.reduce((sum, p) => sum + p.points, 0)
  let n = 0
  while (n + 1 < LEVELS.length && total >= LEVELS[n + 1][0]) n++
  const [from, name] = LEVELS[n]
  const next = LEVELS[n + 1]
  return {
    total, parts, level: n + 1, name,
    nextName: next?.[1] || null,
    nextAt: next?.[0] || null,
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
