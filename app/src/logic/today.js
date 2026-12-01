// Today's practice (#74, #101): see quiz, listen quiz, new chord, a new song with it.
// One new chord a week: on the other days of its week, steps 3 + 4 are two new songs with that chord.
import { nextChordsToLearn, playableSongs, songKey, isStarted } from './songs.js'
import { makeDaily } from './quiz.js'
import { stageOf } from './songbook.js'
import { PICKING, STRUMMING } from './picking.js'

const PLAN_VERSION = 6 // a plan made by older rules is made again
const DAYS_PER_CHORD = 7
export const CHANGE_GOAL = 20 // chord changes for the daily challenge
export const RHYTHM_ROUNDS = 8 // (#203) rounds of today's strumming / picking pattern

// (#203) Today's strumming or picking pattern: one day strumming, the next picking. Beginners get the easy ones.
export function rhythmFor(date, beginner) {
  const day = Math.round(Date.parse(date) / 86400000)
  const kind = day % 2 === 0 ? 'strum' : 'pick'
  const all = kind === 'strum' ? STRUMMING : PICKING
  const list = all.filter((p) => p.level === 'Easy' || (!beginner && p.level === 'Medium'))
  return { kind, id: pickByDay(list, date).id }
}
const BEGINNER = 4 // fewer chords than this: no week of songs, keep learning the chord until I know it (#111)

const LEVEL = { easy: 1, medium: 2, hard: 3 }
export const MAX_WEEK_SONGS = 3

// Songs for this week's chord (#117): playable with my chords + it, new to me.
// Best first: my wishlist, easy, then few chords (so the new chord is a bigger part of the song).
export function weekChoices(library, knownChords, marks, chord) {
  if (!chord) return []
  return playableSongs(library.filter((s) => s.chords?.includes(chord)), [...knownChords, chord])
    .filter((s) => stageOf(marks[songKey(s)]) !== 'known') // a song I'm learning can be this week's song
    .sort((a, b) =>
      (stageOf(marks[songKey(b)]) === 'wish') - (stageOf(marks[songKey(a)]) === 'wish') ||
      (LEVEL[a.difficulty] || 2) - (LEVEL[b.difficulty] || 2) ||
      a.chords.length - b.chords.length)
}

// The queue easiest first (#118): my picks, then the app's picks up to 3.
export function weekQueue(picked, library, knownChords, marks, chord) {
  const ease = (k) => { const s = library.find((x) => songKey(x) === k); return [LEVEL[s?.difficulty] || 2, s?.chords?.length || 9] }
  const byEase = (a, b) => ease(a)[0] - ease(b)[0] || ease(a)[1] - ease(b)[1]
  const more = weekChoices(library, knownChords, marks, chord).map(songKey).filter((k) => !picked.includes(k))
  return [...[...picked].sort(byEase), ...more.slice(0, Math.max(0, MAX_WEEK_SONGS - picked.length)).sort(byEase)]
}

// A song stays in the practice until I marked it done on this many different days (#171)
export const SONG_DAYS = 3

// Days each song was done before today: last plan's counts + its songs I marked done (once a day).
export function songDaysFrom(last, date) {
  if (!last) return {}
  if (last.date === date) return last.songDays || {}
  const days = { ...(last.songDays || {}) }
  for (const k of last.songs || []) if (last.done?.includes('song:' + k)) days[k] = (days[k] || 0) + 1
  return days
}

// Which song of the queue today: the first one not done on 3 days yet (then the old day-by-day order).
export function weekSongToday(queue, learn, date, songDays = null) {
  if (queue.length === 0) return null
  if (songDays) {
    const next = queue.find((k) => (songDays[k] || 0) < SONG_DAYS)
    if (next) return next
  }
  const day = learn ? Math.max(0, Math.round((Date.parse(date) - Date.parse(learn.date)) / 86400000)) % DAYS_PER_CHORD : 0
  return queue[Math.min(queue.length - 1, Math.floor((day * queue.length) / DAYS_PER_CHORD))]
}

// Chord changes (#117): this week's chord with the chord I know that it meets most in my songs.
function changePair(library, knownChords, chord) {
  const others = knownChords.filter((c) => c !== chord)
  if (!chord || others.length === 0) return null
  const meet = new Map(others.map((c) => [c, 0]))
  for (const s of library) if (s.chords?.includes(chord)) for (const c of s.chords) if (meet.has(c)) meet.set(c, meet.get(c) + 1)
  const best = [...meet.entries()].sort((a, b) => b[1] - a[1])[0][0]
  return [chord, best]
}

// Another song every day, the same all day.
function pickByDay(list, date) {
  if (list.length === 0) return null
  const n = [...date].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 100003, 7)
  return list[n % list.length]
}

// learn = { chord, date }: my last new chord. Still its week?
function inWeek(learn, date) {
  if (!learn) return false
  const days = Math.round((Date.parse(date) - Date.parse(learn.date)) / 86400000)
  return days >= 0 && days < DAYS_PER_CHORD
}

const weekNow = (learn, date, knownChords) => inWeek(learn, date) && (knownChords.length >= BEGINNER || learn.date === date)

// Realistic (#76): every song uses only chords I know + this week's chord.
// last = the plan before this one. Same day: the quiz, my guesses and a chord I already practiced stay.
export function makePlan(library, knownChords, marks, date, last = null, learning = []) {
  const sameDay = last?.date === date
  // My last new chord (a plan from older rules: its chord, if I practiced it)
  const learn = last?.learn || (last?.chord && last.done.includes('chord') ? { chord: last.chord, date: last.date } : null)
  const week = weekNow(learn, date, knownChords)
  // The chord to offer: one I'm still learning comes before a new one (#104)
  const unlocks = nextChordsToLearn(library, knownChords, marks)
  const offer = (unlocks.find((u) => learning.includes(u.chord)) || unlocks[0])?.chord || null
  const chord = week ? (learn.date === date ? learn.chord : null) : sameDay && last.v === PLAN_VERSION && unlocks.some((u) => u.chord === last.chord) ? last.chord : offer
  const weekChord = week ? learn.chord : chord
  const ready = playableSongs(library, weekChord ? [...knownChords, weekChord] : knownChords).filter((s) => !isStarted(marks, s))

  // New songs only: this week's chord first, then not used lately, then my wishlist (#95).
  const used = sameDay ? last.used || [] : [...(last?.used || []), ...(last?.songs || [])].slice(-14)
  const score = (s) => (s.chords.includes(weekChord) ? 4 : 0) + (used.includes(songKey(s)) ? 0 : 2) + (stageOf(marks[songKey(s)]) === 'wish' ? 1 : 0)
  // This week's songs (#117, #118): I choose 1–3, the app fills up to 3 and plays them easiest first, one at a time.
  const choices = weekChoices(library, knownChords, marks, weekChord).filter((s) => !isStarted(marks, s)).map(songKey)
  const fits = (k) => { const s = library.find((x) => songKey(x) === k); return !!s?.chords && playableSongs([s], [...knownChords, weekChord]).length > 0 }
  const same = last?.weekChord === weekChord
  const kept = same ? (last.weekSongs || []).filter(fits) : []
  const weekPicked = same && !!last.weekPicked && kept.length > 0
  const weekSongs = weekPicked ? kept : []
  const songs = weekChord && choices.length ? [] : null // null = no week songs → new songs every day (as before)
  const songDays = songDaysFrom(last, date)
  const today = weekSongToday(weekSongs, learn, date, songDays)
  if (songs && today) songs.push(library.find((s) => songKey(s) === today))
  const daily = songs || []
  // Yesterday's new songs stay until done on 3 days (#171) – if I can still play them and don't know them yet
  if (!songs) {
    for (const k of last?.songs || []) {
      const s = library.find((x) => songKey(x) === k)
      if (s?.chords && (songDays[k] || 0) < SONG_DAYS && stageOf(marks[k]) !== 'known' &&
          playableSongs([s], weekChord ? [...knownChords, weekChord] : knownChords).length && daily.length < (chord ? 1 : 2)) daily.push(s)
    }
  }
  while (!songs && daily.length < (chord ? 1 : 2)) {
    const left = ready.filter((s) => !daily.includes(s))
    const best = Math.max(...left.map(score))
    const s = pickByDay(left.filter((x) => score(x) === best), date)
    if (!s) break
    daily.push(s)
  }
  const keepQuiz = sameDay && last.v === PLAN_VERSION && last.quiz
  return {
    v: PLAN_VERSION,
    date,
    chord,
    learn,
    first: !!chord && knownChords.length === 0,
    again: !!chord && learning.includes(chord) && !(sameDay && learn), // still learning it
    songs: daily.map(songKey),
    weekChord,
    weekSongs,
    weekPicked,
    canPick: !!songs, // there are songs to choose for this week
    change: changePair(library, knownChords, weekChord),
    rhythm: rhythmFor(date, knownChords.length < 5),
    used,
    songDays,
    quiz: keepQuiz || makeDaily(knownChords, date, last?.v === PLAN_VERSION ? last.quiz : null),
    picks: (keepQuiz && last.picks) || {}, // my quiz guesses: { see: ['G', 'C'], hear: [] }
    done: [],
  }
}

// Is a saved plan still right? (My chords can change after it was made, or arrive later from another device.)
export function planFits(plan, library, knownChords) {
  if (plan.v !== PLAN_VERSION) return false
  if (plan.weekSongs?.length && !plan.weekPicked) return false // made by the older rule (songs picked for me) → choose first (#120)
  const week = weekNow(plan.learn, plan.date, knownChords)
  if (week && plan.chord !== (plan.learn.date === plan.date ? plan.learn.chord : null)) return false
  const extra = week ? plan.learn.chord : plan.chord
  const songs = library.filter((s) => plan.songs.includes(songKey(s)))
  return playableSongs(songs, extra ? [...knownChords, extra] : knownChords).length === songs.length
}

// The steps to show. Songs that left the playlist are skipped.
export function planSteps(plan, library) {
  const song = (key) => library.find((s) => songKey(s) === key)
  const weekChord = inWeek(plan.learn, plan.date) ? plan.learn.chord : plan.chord
  const steps = []
  if (plan.quiz?.see) steps.push({ id: 'quiz-see', kind: 'quiz', mode: 'see', label: 'See quiz', title: 'Which chord is this?' })
  if (plan.quiz?.hear) steps.push({ id: 'quiz-hear', kind: 'quiz', mode: 'hear', label: 'Listen quiz', title: 'Which chord do you hear?' })
  if (plan.chord) steps.push({ id: 'chord', kind: 'chord', title: plan.chord, label: plan.again ? 'Keep learning' : plan.first ? 'Your first chord' : 'New chord this week' })
  if (plan.change) steps.push({ id: 'changes', kind: 'changes', pair: plan.change, title: plan.change.join(' ↔ '), label: `Chord changes · ${CHANGE_GOAL} changes` })
  // (#203) strumming / picking – plans made before #203 get one too (easy patterns)
  const rhythm = plan.rhythm || rhythmFor(plan.date, true)
  const pattern = (rhythm.kind === 'strum' ? STRUMMING : PICKING).find((p) => p.id === rhythm.id)
  if (pattern) steps.push({ id: 'rhythm', kind: 'rhythm', tab: rhythm.kind === 'strum' ? 'strumming' : 'picking', pid: pattern.id, title: pattern.name, label: `${rhythm.kind === 'strum' ? 'Strumming' : 'Picking'} · ${RHYTHM_ROUNDS} rounds` })
  // The song goal comes last, after the chord changes (#121)
  if (plan.canPick && !plan.weekPicked) steps.push({ id: 'pick-song', kind: 'pick', label: "This week's goal", title: `Play a song with ${plan.weekChord}` })
  for (const key of plan.songs) {
    const s = song(key)
    if (!s) continue
    const day = ` · day ${Math.min(SONG_DAYS, (plan.songDays?.[key] || 0) + 1)} of ${SONG_DAYS}`
    steps.push({ id: 'song:' + key, kind: 'song', change: !!plan.weekSongs?.includes(key), song: s, title: s.title, label: (plan.weekSongs?.includes(key) ? `This week's goal · song ${plan.weekSongs.indexOf(key) + 1} of ${plan.weekSongs.length}` : s.chords?.includes(weekChord) ? `Song with ${weekChord}` : 'Song') + day })
  }
  return steps
}
