// Today's practice (#74, #101): see quiz, listen quiz, new chord, a new song with it.
// One new chord a week: on the other days of its week, steps 3 + 4 are two new songs with that chord.
import { nextChordsToLearn, playableSongs, songKey, isStarted } from './songs.js'
import { makeDaily, quizChords, CHALLENGE_MIN } from './quiz.js'
import { stageOf } from './songbook.js'
import { PICKING, STRUMMING } from './picking.js'

const PLAN_VERSION = 7 // a plan made by older rules is made again (7 = Sheer's 4-step day, #214)
const DAYS_PER_CHORD = 7
export const CHANGE_GOAL = 20 // chord changes for the daily challenge
export const RHYTHM_ROUNDS = 10 // (#203) rounds of today's strumming / picking pattern (#233: 10, Sheer)

// (#203) Today's strumming or picking pattern: one day strumming, the next picking. Beginners get the easy ones.
export function rhythmFor(date, beginner) {
  const day = Math.round(Date.parse(date) / 86400000)
  const kind = day % 2 === 0 ? 'strum' : 'pick'
  const all = kind === 'strum' ? STRUMMING : PICKING
  const list = all.filter((p) => p.level === 'Easy' || (!beginner && p.level === 'Medium'))
  return { kind, id: pickByDay(list, date).id }
}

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

// ---------- Daily practice v7 (#214, Sheer's design) ----------
// Always 4 steps: 1 See quiz · 2 Listen quiz · 3 new chord (its day) or ONE practice WITH the chord I'm learning
// (chord changes / strumming / picking, never the same as the last 2 days) · 4 the song for that chord (chosen on the
// new chord's day, then "day N of M" until it's marked on M days – any days, not in a row). The song is learned →
// the next day brings the next new chord. 5 = a bonus, shown only after all 4 are done.
// Once a week each quiz becomes a "10 in a row" challenge. Everything is in todayPlan (synced), so it's per user.
export const SONG_GOAL = 3 // default days per song (Profile can set 2–5)
const dayNum = (date) => Math.round(Date.parse(date) / 86400000)
const PRACTICES = ['changes', 'strum', 'pick']
const STEP3 = ['chord', 'changes', 'rhythm']
export const CHALLENGE_POINTS = 30

// See challenge on one weekday, listen challenge on another (once a week each)
export function challengeToday(date) {
  const d = ((dayNum(date) % 7) + 7) % 7
  return d === 1 ? 'see' : d === 4 ? 'hear' : null
}
// Today's practice kind: not one of the last 2 days (a real rotation), only kinds that can run
function pickPractice(options, recent) {
  const fresh = options.filter((k) => !recent.includes(k))
  if (fresh.length) return fresh[0]
  return options.find((k) => k !== recent[0]) || options[0]
}
// A strumming / picking pattern (beginners: easy ones), not the same as last time
function patternFor(kind, date, beginner, avoid) {
  const all = kind === 'strum' ? STRUMMING : PICKING
  const list = all.filter((p) => p.level === 'Easy' || (!beginner && p.level === 'Medium'))
  return (pickByDay(list.filter((p) => p.id !== avoid), date + kind) || list[0])?.id
}

// learn = { chord, date, song, days }: the chord I'm learning, its song, and how many days I practiced in this cycle
export function makePlan(library, knownChords, marks, date, last = null, learning = [], opts = {}) {
  const goal = Math.min(5, Math.max(2, Number(opts.songGoal) || SONG_GOAL))
  const sameDay = last?.date === date
  const songDays = songDaysFrom(last, date)
  const fits = (k, chord) => { const s = library.find((x) => songKey(x) === k); return !!s?.chords && playableSongs([s], chord ? [...knownChords, chord] : knownChords).length > 0 }

  // 1. The learning cycle (old plans: the week's chord + its first unfinished week song)
  let learn = last?.learn ? { ...last.learn } : (last?.chord && last.done?.includes('chord') ? { chord: last.chord, date: last.date } : null)
  if (learn && learn.song === undefined) learn.song = (last?.weekPicked && (last.weekSongs || []).find((k) => (songDays[k] || 0) < goal)) || null
  if (learn && !sameDay && last) {
    const did = (last.done || []).some((id) => STEP3.includes(id) || id.startsWith('song:'))
    learn.days = (learn.days || 0) + (did ? 1 : 0)
  }
  let finished = sameDay ? last.finished || null : null
  const choicesFor = (chord) => weekChoices(library, knownChords, marks, chord).filter((s) => !isStarted(marks, s)).map(songKey)
  if (learn && !sameDay) {
    const songDone = learn.song && ((songDays[learn.song] || 0) >= goal || stageOf(marks[learn.song]) === 'known' || !fits(learn.song, learn.chord))
    // (#258) A first song in the first week: while I can't play ANY song yet (a beginner's first chords), a chord with
    // no song moves on after ONE practice day, not the full song goal – the first song step came only on day 7–10.
    // Once a song is playable, everything is as before (a chord stays until its song is learned).
    const canPlayAny = playableSongs(library, [...knownChords, learn.chord]).length > 0
    const noSong = !learn.song && (!choicesFor(learn.chord).length && (learn.days || 0) >= (canPlayAny ? goal : 1))
    if (songDone || noSong) { finished = learn.chord; learn = null } // learned → today a new chord
  }
  // The finished chord counts as known from now on (MainApp saves it), so the next chord is a NEW one
  if (finished && !knownChords.includes(finished)) knownChords = [...knownChords, finished]

  // 2. Step 3: the new chord, or a practice with the chord I'm learning
  const unlocks = nextChordsToLearn(library, knownChords, marks)
  const offer = (unlocks.find((u) => learning.includes(u.chord)) || unlocks[0])?.chord || null
  const learnedToday = learn && learn.date === date
  const chord = learn ? (learnedToday ? learn.chord : null)
    : sameDay && last.v === PLAN_VERSION && last.chord && unlocks.some((u) => u.chord === last.chord) ? last.chord : offer
  const weekChord = learn ? learn.chord : chord
  const change = changePair(library, knownChords, weekChord)
  const recent = sameDay ? last.recent || [] : [last?.practice, ...(last?.recent || [])].filter(Boolean).slice(0, 2)
  const beginner = knownChords.length < 5
  let practice = null
  let rhythm = null
  if (!chord) {
    practice = sameDay && last.v === PLAN_VERSION && last.practice ? last.practice : pickPractice(PRACTICES.filter((k) => k !== 'changes' || change), recent)
    if (practice !== 'changes') rhythm = sameDay && last.v === PLAN_VERSION && last.rhythm?.kind === practice ? last.rhythm : { kind: practice, id: patternFor(practice, date, beginner, last?.rhythm?.id) }
  }

  // 3. Step 4: the cycle's song · choose it · or (no song with this chord) a song I can already play
  const pickedSong = (sameDay || last?.weekChord === weekChord) ? last?.pickedSong || null : null
  const song = learn?.song || (pickedSong && fits(pickedSong, weekChord) ? pickedSong : null)
  const canPick = !song && !!weekChord && choicesFor(weekChord).length > 0
  let songs = song ? [song] : []
  if (!song && !canPick) {
    const keep = (last?.songs || []).find((k) => fits(k, weekChord) && (songDays[k] || 0) < goal && stageOf(marks[k]) !== 'known')
    const ready = playableSongs(library, weekChord ? [...knownChords, weekChord] : knownChords).filter((s) => !isStarted(marks, s))
    const any = keep || songKey(pickByDay(ready, date) || {}) || null
    songs = any && library.some((s) => songKey(s) === any) ? [any] : []
  }

  const keepQuiz = sameDay && last.v === PLAN_VERSION && last.quiz
  return {
    v: PLAN_VERSION,
    date,
    goal,
    chord,
    learn,
    finished, // the chord whose song I just learned → MainApp marks it known
    first: !!chord && knownChords.length === 0,
    again: !!chord && learning.includes(chord) && !learnedToday,
    weekChord,
    pickedSong,
    canPick,
    songs,
    songDays,
    change,
    practice,
    rhythm,
    recent,
    canChallenge: quizChords(knownChords).length >= CHALLENGE_MIN, // (#217) the 10-question challenge needs 5 chords
    challenge: quizChords(knownChords).length >= CHALLENGE_MIN ? challengeToday(date) : null,
    quiz: keepQuiz || makeDaily(knownChords, date, last?.v === PLAN_VERSION ? last.quiz : null),
    picks: (keepQuiz && last.picks) || {}, // my quiz guesses: { see: ['G', 'C'], hear: [] }
    done: sameDay && last.v === PLAN_VERSION ? last.done : [],
  }
}

// Is a saved plan still right? (My chords can change after it was made, or arrive later from another device.)
export function planFits(plan, library, knownChords) {
  if (plan.v !== PLAN_VERSION) return false
  const extra = plan.weekChord
  const songs = library.filter((s) => plan.songs.includes(songKey(s)))
  return songs.length === plan.songs.length && playableSongs(songs, extra ? [...knownChords, extra] : knownChords).length === songs.length
}

// The song's day task – shown only on the song's own page (Sheer: the practice list stays short)
export function songDayTask(day, goal) {
  if (day <= 1) return { name: 'Get the chords', task: "The song's chords one by one, then slow changes between them.", done: 'You switch between them without stopping.' }
  if (day >= goal) return { name: 'Play it through', task: 'The whole song: the full chord sheet, or along with the recording.', done: 'Mark it, and the song is learned!' }
  return { name: 'Get the rhythm', task: "The song's strumming with the metronome, slowly (about 70% of the song's speed).", done: '8 rounds on the beat.' }
}

function practiceStep(plan, kind, rhythm, id) {
  const chord = plan.weekChord
  if (kind === 'changes' && plan.change) return { id, kind: 'changes', pair: plan.change, title: plan.change.join(' ↔ '), label: `Chord changes · ${CHANGE_GOAL} changes` }
  if (kind === 'strum' || kind === 'pick') {
    const pattern = (kind === 'strum' ? STRUMMING : PICKING).find((p) => p.id === rhythm?.id)
    if (pattern) return { id, kind: 'rhythm', chord, tab: kind === 'strum' ? 'strumming' : 'picking', pid: pattern.id, title: pattern.name + (chord ? ` · on ${chord}` : ''), label: `${kind === 'strum' ? 'Strumming' : 'Picking'} · ${RHYTHM_ROUNDS} rounds` }
  }
  return null
}

// The steps to show: 4 (fewer when something can't run yet), + the bonus once all of them are done.
export function planSteps(plan, library) {
  if (plan.v !== PLAN_VERSION) return []
  const song = (key) => library.find((s) => songKey(s) === key)
  const steps = []
  const quizStep = (mode) => plan.challenge === mode
    ? { id: 'challenge-' + mode, kind: 'challenge', mode, label: `${mode === 'see' ? 'See' : 'Listen'} challenge · weekly`, title: '10 right in a row' }
    : { id: 'quiz-' + mode, kind: 'quiz', mode, label: mode === 'see' ? 'See quiz' : 'Listen quiz', title: mode === 'see' ? 'Which chord is this?' : 'Which chord do you hear?' }
  if (plan.quiz?.see) steps.push(quizStep('see'))
  if (plan.quiz?.hear) steps.push(quizStep('hear'))
  if (plan.chord) steps.push({ id: 'chord', kind: 'chord', title: plan.chord, label: plan.again ? 'Keep learning' : plan.first ? 'Your first chord' : 'New chord' })
  else { const p = practiceStep(plan, plan.practice, plan.rhythm, plan.practice === 'changes' ? 'changes' : 'rhythm'); if (p) steps.push(p) }
  if (plan.canPick) steps.push({ id: 'pick-song', kind: 'pick', label: 'Your song for this chord', title: `Choose a song with ${plan.weekChord}` })
  for (const key of plan.songs) {
    const s = song(key)
    if (!s) continue
    const day = Math.min(plan.goal, (plan.songDays?.[key] || 0) + 1)
    const mine = key === plan.learn?.song || key === plan.pickedSong
    steps.push({ id: 'song:' + key, kind: 'song', change: mine, song: s, day, of: plan.goal, title: s.title, label: `Song · day ${day} of ${plan.goal}` })
  }
  // 5. Bonus – hidden until the 4 are done: a challenge (if none today), else a practice that wasn't played today
  if (steps.length && steps.every((x) => plan.done.includes(x.id))) {
    const b = bonusStep(plan)
    if (b) steps.push({ ...b, bonus: true, label: 'Bonus · ' + b.label })
  }
  return steps
}
function bonusStep(plan) {
  const day = dayNum(plan.date)
  if (!plan.challenge && plan.canChallenge) {
    const mode = day % 2 === 0 && plan.quiz?.hear ? 'hear' : plan.quiz?.see ? 'see' : null
    if (mode) return { id: 'bonus-challenge-' + mode, kind: 'challenge', mode, label: `${mode === 'see' ? 'See' : 'Listen'} challenge`, title: '10 right in a row' }
  }
  const kinds = PRACTICES.filter((k) => k !== plan.practice && (k !== 'changes' || plan.change))
  const kind = kinds[day % Math.max(1, kinds.length)]
  if (!kind) return null
  const rhythm = kind === 'changes' ? null : { kind, id: patternFor(kind, plan.date + 'b', true, plan.rhythm?.id) }
  return practiceStep(plan, kind, rhythm, 'bonus-' + kind)
}
