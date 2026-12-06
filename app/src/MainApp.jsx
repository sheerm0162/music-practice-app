// The main app (#167): everything after login or in the demo. Its own file, loaded only when needed,
// so the login / sign-up / case study pages open fast on a slow connection.
import { makePlan, planFits, planSteps, RHYTHM_ROUNDS } from './logic/today.js'
import { stageOf, withStage } from './logic/songbook.js'
import { logPage } from './buglog.js'
import { quizState } from './logic/quiz.js'
import { confetti, buzz, toast } from './celebrate.js'
import { useState, useMemo, useEffect, useContext, useRef } from 'react'
import { lookupSongs, requestMissing, missingKeys, saveLookup, clearDataCache, searchedKeys, rememberSearched, onScreen } from './data.js'
import { toCsv, parsePlaylist, buildLibrary, simplifyChord, easyLibrary, songKey } from './logic/songs.js'
import NextStep from './components/NextStep.jsx'
import { PointsToast, LevelUp } from './components/Points.jsx'
import { myPoints, stepPoints } from './logic/points.js'
import SearchProgress from './components/SearchProgress.jsx'
import { planRenames, applyRenames, resolveKey, mergePlaylists } from './logic/match.js'
import { usePersistentState } from './storage.js'
import { demoData } from './demo.js'
import Home from './pages/Home.jsx'
import MyChords from './pages/MyChords.jsx'
import MyPlaylist from './pages/MyPlaylist.jsx'
import SongPage from './pages/SongPage.jsx'
import Quiz from './pages/Quiz.jsx'
import WeekPick from './pages/WeekPick.jsx'
import Rhythm from './pages/Rhythm.jsx'
import Practice from './pages/Practice.jsx'
import PlayByChord from './pages/PlayByChord.jsx'
import MyProgress from './pages/MyProgress.jsx'
import Welcome, { SongsScreen } from './pages/Welcome.jsx'
import { fetchPlaylistCsv, rememberLink } from './logic/playlistLink.js'
import MyProfile from './pages/MyProfile.jsx'
import DialogHost, { askUser } from './components/AppDialog.jsx'
import TabBar from './components/TabBar.jsx'
import { supabase } from './supabase.js'
import { CapoContext, GuitarContext, EasyContext } from './settings.js'
import { weekStreak, dateStr } from './logic/progress.js'
import AddToHome, { shouldAskSave, markAskedSave } from './pages/AddToHome.jsx'
import RateDay from './components/RateDay.jsx'
import SearchDone from './components/SearchDone.jsx'
import './App.css'

// Holds the "I play with a capo" setting and shares it with every screen.
// Also holds "My guitar" + my guitar marks per song (v0.5).
// About how long the online search takes for n songs while the app is open (#192): ~10 s a song (server logs: 6 songs a ~50 s call)

export default function MainApp({ email, data, demo, onExitDemo, onJoin = null }) {
  const [useCapo, setUseCapo] = usePersistentState('useCapo', false) // off by default (#36)
  const [guitar, setGuitar] = usePersistentState('guitarType', null) // classical / acoustic / electric
  const [overrides, setOverrides] = usePersistentState('guitarOverrides', {}) // { "title|artist": 'electric' | 'classical' | 'any' }
  const [easy, setEasy] = usePersistentState('easyChords', false) // off by default (#133)
  return (
    <EasyContext.Provider value={{ easy, setEasy }}>
    <CapoContext.Provider value={{ useCapo, setUseCapo }}>
      <GuitarContext.Provider value={{ guitar, overrides, setOverrides }}>
        <MainAppInner email={email} data={data} demo={demo} onExitDemo={onExitDemo} onJoin={onJoin} guitar={guitar} setGuitar={setGuitar} />
      </GuitarContext.Provider>
    </CapoContext.Provider>
    </EasyContext.Provider>
  )
}

// The main app: remembers which page is open and the user's data.
function MainAppInner({ email, data, demo, onExitDemo, onJoin, guitar, setGuitar }) {
  const { defaultPlaylistText } = data
  const [found, setFound] = useState(data) // chords, links, marks (a user's own playlist: from the lookup, #61)
  const { chordData, songLinks, guitarMarks, aliases } = data.personal ? found : data
  const { overrides, setOverrides } = useContext(GuitarContext)
  const { easy } = useContext(EasyContext)
  const [page, setPage] = useState('home')
  // Saved in the browser:
  const [knownChords, setKnownChords] = usePersistentState('knownChords', [])
  const [learningList, setLearningList] = usePersistentState('learningChords', [])
  const learningChords = useMemo(() => learningList.filter((c) => !knownChords.includes(c)), [learningList, knownChords])
  // A chord is 'learning', 'known' or null (#104)
  function setChordStage(chord, stage) {
    award('Chord progress') // (#202)
    const without = (list) => list.filter((c) => c !== chord)
    setKnownChords(stage === 'known' ? [...without(knownChords), chord] : without(knownChords))
    setLearningList(stage === 'learning' ? [...without(learningList), chord] : without(learningList))
  }
  // Chords saved before the "A# / Bb" labels (e.g. "Bb") -> convert to the new label once.
  useEffect(() => {
    const fixed = [...new Set(knownChords.map(simplifyChord))]
    if (fixed.join() !== knownChords.join()) setKnownChords(fixed)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [marks, setMarks] = usePersistentState('songMarks', {}) // { "title|artist": { known, wish } }
  const [playlistText, setPlaylistText] = usePersistentState('playlistText', null)
  const latestText = useRef(playlistText) // (#229) the playlist NOW – a long search must not use the copy from when it started
  latestText.current = playlistText
  const [playlistLinks, setPlaylistLinks] = usePersistentState('playlistLinks', []) // (#271) [{ source, link }] for "Update my playlist"
  const [importSheet, setImportSheet] = useState(null) // (#270) { mode, update } while the "pick your app" steps are open
  const [sheets, setSheets] = usePersistentState('chordSheets', {}) // pasted chord sheets (not shown any more, #68 – saved ones are kept)
  const [openSong, setOpenSong] = useState(null) // the song shown on the Song page
  const [backTo, setBackTo] = useState('home') // where "Back" goes from the Song page
  const [playlistFilter, setPlaylistFilter] = useState('chords') // filter My Playlist opens with
  const [rhythmTab, setRhythmTab] = useState({ tab: 'metronome' }) // which part Rhythm opens with (#114); pair = today's challenge (#117)
  const [funQuiz, setFunQuiz] = useState('see') // which quiz opens first on My Chords
  const [quizFrom, setQuizFrom] = useState('chords') // the page Back returns to
  const [dailyQuiz, setDailyQuiz] = useState(null) // 'see' / 'hear' = quiz from Today's practice, null = for fun
  const [chosenChord, setChosenChord] = useState(null) // chord picked on Play by Chord
  const [practiceDays, setPracticeDays] = usePersistentState('practiceDays', []) // ["2026-11-15", ...]
  const [weekGoal, setWeekGoal] = usePersistentState('weekGoalDays', data.personal ? 3 : 4) // days per week
  const [dayCount, setDayCount] = usePersistentState('dayCountSteps', 'all') // steps that count a practice day: 'all' or 1–3 (#172)
  const [songGoal, setSongGoal] = usePersistentState('songDaysGoal', 3) // (#214) days to practice each song (Profile: 2–5)
  const [plan, setPlan] = usePersistentState('todayPlan', null) // today's practice (#74)
  const [firstName, setFirstName] = usePersistentState('firstName', '') // for "Hi …!" in My Profile (#92)
  // The name comes from the welcome setup (#106). Sheer's account is older: set once from their computer.
  useEffect(() => {
    if (import.meta.env.DEV && !data.preview && !firstName && email?.startsWith('sheer')) setFirstName('Sheer')
  }, [firstName, email]) // eslint-disable-line react-hooks/exhaustive-deps
  const [setupStep, setSetupStep] = usePersistentState('setupStep', null) // welcome setup: 0, 1… or 'done' (#106)
  const [samples, setSamples] = usePersistentState('sampleSongs', false) // sample songs next to my own (#111)
  const [level, setLevel] = usePersistentState('playerLevel', null) // beginner / intermediate / advanced

  useEffect(() => logPage(page), [page])

  function showSong(song, from) {
    setOpenSong(song)
    setBackTo(from)
    setPage('song')
  }

  // Go to a page; for Play by Chord we can also pass a chord to open with.
  // For My Playlist: a filter to open with (e.g. 'wish' from the Home wishlist card).
  function goTo(target, extra, from) {
    if (target === 'byChord') setChosenChord(extra || null)
    if (target === 'quiz') {
      const fun = !extra || extra.startsWith('fun-')
      setDailyQuiz(fun ? null : extra)
      setQuizFrom(!fun ? 'practice' : from || 'chords')
      setFunQuiz(extra === 'fun-hear' ? 'hear' : 'see')
    }
    if (target === 'rhythm') setRhythmTab(typeof extra === 'object' ? extra : { tab: extra || 'metronome' })
    if (target === 'playlist') setPlaylistFilter(extra || 'chords')
    setPage(target)
    window.scrollTo(0, 0)
  }

  // (#282, B5) The phone's Back gesture: each screen change is a step in the browser's history, so Back (Android button,
  // iPhone swipe) goes to the previous screen instead of leaving the app. The screens stay in memory; the history only
  // holds their number. The app's own Back buttons go back in the same history, so the two never disagree.
  const nav = useRef({ stack: [], idx: 0, restoring: false, going: false })
  const snap = () => ({ page, openSong, backTo, playlistFilter, rhythmTab, funQuiz, quizFrom, dailyQuiz, chosenChord })
  const current = useRef(null)
  current.current = snap()
  const sameScreen = (a, b) => !!a && !!b && a.page === b.page && (a.page !== 'song' || (!!a.openSong && !!b.openSong && songKey(a.openSong) === songKey(b.openSong)))
  useEffect(() => {
    const n = nav.current, s = current.current
    if (n.restoring) { n.restoring = false; return }
    if (!n.stack.length) {
      n.stack = [s]; n.idx = 0
      try { window.history.replaceState({ ...(window.history.state || {}), pyl: 0 }, '') } catch { /* old browser */ }
      return
    }
    if (sameScreen(n.stack[n.idx], s)) { n.stack[n.idx] = s; return }
    if (n.idx > 0 && sameScreen(n.stack[n.idx - 1], s)) { n.stack[n.idx - 1] = s; n.going = true; window.history.back(); return } // an in-app Back button
    n.stack = n.stack.slice(0, n.idx + 1); n.stack.push(s); n.idx++
    try { window.history.pushState({ pyl: n.idx }, '') } catch { /* old browser */ }
  }, [page, openSong])
  useEffect(() => {
    const onPop = (e) => {
      const n = nav.current, i = e.state?.pyl
      if (n.going) { n.going = false; if (typeof i === 'number') n.idx = i; return }
      // after a reload the screens are gone → Home
      const s = typeof i === 'number' && n.stack[i] ? n.stack[i] : { ...current.current, page: 'home', openSong: null }
      if (typeof i === 'number' && n.stack[i]) n.idx = i
      else { n.stack = [s]; n.idx = 0 }
      if (sameScreen(current.current, s)) return
      n.restoring = true
      setOpenSong(s.openSong); setBackTo(s.backTo); setPlaylistFilter(s.playlistFilter); setRhythmTab(s.rhythmTab)
      setFunQuiz(s.funQuiz); setQuizFrom(s.quizFrom); setDailyQuiz(s.dailyQuiz); setChosenChord(s.chosenChord)
      setPage(s.page)
      window.scrollTo(0, 0)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  // My own playlist (#61): ask the shared list which of my songs have chords.
  // check = { percent, ready } while it runs (null = nothing new to check); failed → tried again when the internet is back.
  const [check, setCheck] = useState(null)
  const firstCheck = useRef(true)
  // Songs without chords → the online search finds them (#137, api/find-chords.js), a few songs per call.
  // Each time it finds some, we ask the shared list again, so the chords show up by themselves.
  const [searchDone, setSearchDone] = useState(false) // (#266) the "Your playlist is ready" pop-up
  const announce = useRef(false) // (#268) a new playlist was checked → say "ready" once its search is over (or when nothing needs searching)
  if (import.meta.env.DEV) window.__pylSearchDone = () => setSearchDone(true) // localhost only: see the pop-up
  const [finding, setFinding] = useState(null) // { found } while it runs · { error } when it couldn't search
  const [findNote, setFindNote] = useState(0) // pop-up: "N songs – this takes a few minutes" (Sheer, #139)
  const searching = useRef(false)
  const lastRows = useRef(null) // (#207) the last lookup – to go on searching when the app comes back
  const nextFind = useRef(null) // (#222) a new / added playlist while a search runs → searched right after it
  // (#207) One failed call no longer stops the search: the phone pauses the app (switching apps, locking) and the call
  // in the air fails. Now: wait until the app is back on screen, get a fresh login, try again (3 times) – only then a message.
  // Songs the server already searched are remembered on this device, so opening the app again doesn't show
  // "searching" for songs that were searched before and not found.
  async function findMissing(text, rows) {
    if (!import.meta.env.PROD) return // localhost: Profile → "Find chords for new songs"
    // (#222) Sheer: songs of an added / new playlist went to "no chords" – the running search only knew the old songs
    if (searching.current) { nextFind.current = { text, rows }; return }
    lastRows.current = { text, rows }
    // Only MY songs without chords (#180) – the same names the search list got (requestMissing). Stops when they're done.
    const searched = searchedKeys()
    let mine = missingKeys(parsePlaylist(text), rows).filter((k) => !searched.has(k))
    if (!mine.length) { setFinding(null); if (announce.current) { announce.current = false; setSearchDone(true) } return } // (#268) nothing to search: ready right away
    searching.current = true
    let total = 0
    const all = mine.length
    const start = Date.now()
    setFinding({ found: 0, total: all, left: all, start }) // (#200) total / left / start → the progress bar + time left
    let fails = 0
    for (let call = 0; call < 200 && mine.length; call++) {
      await onScreen() // the phone paused the app → wait until it's back
      const session = (await supabase.auth.getSession()).data.session
      if (!session) break
      const r = await fetch('/api/find-chords', { method: 'POST', headers: { Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ keys: mine.slice(0, 40) }) })
        .then((x) => x.json().catch(() => ({ error: 'HTTP ' + x.status }))).catch((e) => ({ error: 'network: ' + (e?.message || e) }))
      if (r.error && !r.tried) {
        console.warn('find-chords failed', r.error, document.hidden ? '(app was hidden)' : '')
        if (document.hidden) continue // failed because the app was paused → not a real failure
        if (++fails >= 3) { // 3 real failures in a row → tell the user; the next open / the timer goes on
          setFinding({ error: true })
          await new Promise((ok) => setTimeout(ok, 6000))
          break
        }
        if (/log in/i.test(r.error)) await supabase.auth.refreshSession().catch(() => null)
        await new Promise((ok) => setTimeout(ok, fails * 4000))
        continue
      }
      fails = 0
      total += r.found
      const done = new Set(r.done || [])
      rememberSearched(done)
      mine = mine.filter((k) => !done.has(k))
      setFinding({ found: total, total: all, left: mine.length, start })
      if (r.found) {
        // (#229) Sheer: a song added from the suggestions lost its chords a few minutes later – the search asked again
        // with the OLD playlist and replaced the chords with that answer. Now: the playlist as it is right now.
        const now = latestText.current || text
        const d = await lookupSongs(parsePlaylist(now)).catch(() => null)
        if (d) { setFound(d); saveLookup(d.rows); lastRows.current = { text: now, rows: d.rows } }
      }
      if (!done.size) break // nothing moved (e.g. an old server) → the timer goes on
    }
    searching.current = false
    const next = nextFind.current
    nextFind.current = null
    if (next) return findMissing(next.text, next.rows) // keeps "searching…" on – no flash of "no chords"
    // (#266) Sheer: when the whole playlist was searched, refresh the songs once more and say so ("Your playlist is ready")
    if (!mine.length) {
      const now = latestText.current || text
      const d = await lookupSongs(parsePlaylist(now)).catch(() => null)
      if (d && d.chordData.songs.length >= foundCount.current) { setFound(d); saveLookup(d.rows); lastRows.current = { text: now, rows: d.rows } }
      if (announce.current) { announce.current = false; setSearchDone(true) } // (#268) shows when the app is back on screen, too
    }
    setFinding(null)
  }
  // (#231) Sheer: in Safari / Google (no Home Screen app) you had to reload the page to see songs found while you were
  // away (the server keeps searching every 10 min). Now: back on the page + songs still without chords → ask the
  // shared list again, quietly, and show the new chords. At most every 15 s; never shows fewer songs than before.
  const foundCount = useRef(0)
  foundCount.current = found.chordData.songs.length
  const lastRefresh = useRef(0)
  async function refreshFound() {
    const text = latestText.current
    if (!text || !data.personal || data.preview || !navigator.onLine || Date.now() - lastRefresh.current < 15000) return
    const songs = parsePlaylist(text)
    if (foundCount.current >= songs.length) return // every song has chords already
    lastRefresh.current = Date.now()
    const d = await lookupSongs(songs).catch(() => null)
    if (d && latestText.current === text && d.chordData.songs.length >= foundCount.current) {
      setFound(d)
      saveLookup(d.rows)
      lastRows.current = { text, rows: d.rows }
    }
  }
  // (#207) Back to the app with songs still waiting → go on searching
  useEffect(() => {
    const back = () => {
      if (document.hidden) return
      refreshFound()
      if (lastRows.current && !searching.current) findMissing(lastRows.current.text, lastRows.current.rows)
    }
    document.addEventListener('visibilitychange', back)
    window.addEventListener('pageshow', back) // (#231) iPhone Safari can bring the page back without a visibility change
    window.addEventListener('focus', back)
    return () => {
      document.removeEventListener('visibilitychange', back)
      window.removeEventListener('pageshow', back)
      window.removeEventListener('focus', back)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [tryNo, setTryNo] = useState(0)
  useEffect(() => {
    if (!data.personal || !playlistText) return
    if (!navigator.onLine) {
      setCheck((c) => (found.chordData.songs.length ? c : { failed: true }))
      return
    }
    let on = true
    let hide
    // Opening the app again: the device already has the chords → check quietly
    const quiet = firstCheck.current && found.chordData.songs.length > 0
    firstCheck.current = false
    if (!quiet) setCheck({ percent: 0, ready: 0 })
    const show = (d) => on && setFound(d)
    lookupSongs(parsePlaylist(playlistText), (percent, d) => {
      if (!on) return
      if (!quiet) setCheck({ percent, ready: d.chordData.songs.length })
      if (d.chordData.songs.length >= found.chordData.songs.length) show(d) // never hide songs the device already knows
    }).then((d) => {
      if (!on) return
      if (!data.preview) saveLookup(d.rows)
      // New playlist → add its missing songs to the search list; every open → go on searching what's left (#136, #137)
      if (!data.preview && !quiet) announce.current = true // (#268)
      // (#279) A normal open (quiet) used to skip this → songs from before the search list (28 Nov) were never searched.
      // Now a quiet open also sends my songs without chords once a day (no progress sheet, nothing on screen).
      const day = new Date().toDateString()
      let sentToday = false
      try { sentToday = localStorage.getItem('pyl:requested-day') === day } catch { /* blocked – send */ }
      if (!data.preview) (quiet && sentToday ? Promise.resolve(0) : requestMissing(parsePlaylist(playlistText), d.rows)).then((n) => {
        try { localStorage.setItem('pyl:requested-day', day) } catch { /* fine */ }
        if (n && !quiet && import.meta.env.PROD) setFindNote(1) // (#200) opens the progress sheet
        findMissing(playlistText, d.rows)
      })
      show(d)
      hide = setTimeout(() => setCheck(null), 1500)
    }, () => on && !quiet && setCheck({ failed: true })) // failed → keep the device copy
    return () => { on = false; clearTimeout(hide) }
  }, [data.personal, playlistText, tryNo]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!check?.failed) return
    const again = () => setTryNo((n) => n + 1)
    window.addEventListener('online', again)
    return () => window.removeEventListener('online', again)
  }, [check?.failed])

  // Build the song library again only when the playlist changes.
  const noPlaylist = !playlistText && !defaultPlaylistText
  const ownLibrary = useMemo(
    () =>
      (noPlaylist ? [] : buildLibrary(parsePlaylist(playlistText || defaultPlaylistText), chordData, songLinks, aliases)).map((s) => {
        const mark = guitarMarks[resolveKey(s, (k) => k in guitarMarks, aliases)] // checked guitar mark (#49)
        return mark ? { ...s, guitarMark: mark } : s
      }),
    [noPlaylist, playlistText, defaultPlaylistText, chordData, songLinks, guitarMarks, aliases]
  )
  // My songs + the sample songs I don't have
  const library = useMemo(() => {
    let all = ownLibrary
    if (samples && data.personal && !noPlaylist) {
      const mine = new Set(ownLibrary.map((s) => s.title.toLowerCase()))
      all = [...ownLibrary, ...sampleLibrary().filter((s) => !mine.has(s.title.toLowerCase()))]
    }
    return easy ? easyLibrary(all) : all // "Easy chords" switch (#133)
  }, [ownLibrary, samples, noPlaylist, data.personal, easy])

  // mode: 'replace' = the file becomes my playlist · 'add' = keep my songs and add the new ones (#71)
  // A new plan every day (once the songs and their chords are here).
  const today = dateStr()
  const inSetup = data.personal && (noPlaylist || typeof setupStep === 'number') // the first plan waits for the answers (#111)

  // "Save it like an app" (#187): first they use the app, then we ask – after the first practice step or 3 minutes.
  // Phone + browser only, never in the demo or the setup, at most twice (AddToHome.jsx decides).
  const [saveApp, setSaveApp] = useState(false)
  const canAskSave = !demo && !inSetup && shouldAskSave()
  useEffect(() => {
    if (!canAskSave) return
    const t = setTimeout(() => setSaveApp(true), 3 * 60 * 1000)
    return () => clearTimeout(t)
  }, [canAskSave])
  function askSave() {
    if (canAskSave) setTimeout(() => setSaveApp(true), 2500) // after the step's little celebration
  }
  function closeSave(done) {
    markAskedSave(done)
    setSaveApp(false)
  }
  // (#259) "How was it?" – once per account, after the first day with all the steps done (components/RateDay.jsx)
  const [feedbackAsked, setFeedbackAsked] = usePersistentState('feedbackAsked', false)
  const [rateOpen, setRateOpen] = useState(false)
  const hasChords = library.some((s) => s.chords)
  useEffect(() => {
    if (!hasChords || inSetup) return
    if (plan?.date !== today) setPlan(makePlan(library, knownChords, marks, today, plan, learningChords, { songGoal }))
    else if (!planFits(plan, library, knownChords)) {
      // Too hard now → new songs, but what I already did today stays done
      const fresh = makePlan(library, knownChords, marks, today, plan, learningChords, { songGoal })
      const ids = planSteps(fresh, library).map((s) => s.id)
      setPlan({ ...fresh, done: plan.done.filter((id) => ids.includes(id)) })
    }
    else if (planSteps(plan, library).length < 4 && !check) {
      // Made too early (songs / known chords came later, like in the welcome setup) → fill it, keep what's done
      const fresh = makePlan(library, knownChords, marks, today, { ...plan, quiz: plan.quiz?.hear ? plan.quiz : null }, learningChords, { songGoal })
      const ids = planSteps(fresh, library).map((s) => s.id)
      if (ids.length > planSteps(plan, library).length && plan.done.every((id) => ids.includes(id))) setPlan({ ...fresh, done: plan.done })
    }
  }, [hasChords, library, knownChords, today, plan, check, inSetup]) // eslint-disable-line react-hooks/exhaustive-deps
  const todayPlan = plan?.date === today ? plan : null
  // (#214) The song for a chord is learned → that chord is known now (the plan already treats it so)
  useEffect(() => {
    const f = todayPlan?.finished
    if (f && !inSetup && !knownChords.includes(f)) setChordStage(f, 'known')
  }, [todayPlan?.finished]) // eslint-disable-line react-hooks/exhaustive-deps
  // I marked the new chord as known (My Chords) → the step is done too
  const chordLearned = !inSetup && !!todayPlan?.chord && knownChords.includes(todayPlan.chord) && !todayPlan.done.includes('chord')
  useEffect(() => {
    if (chordLearned) toggleStep('chord', planSteps(plan, library))
  }, [chordLearned]) // eslint-disable-line react-hooks/exhaustive-deps
  // A guess in a daily quiz. Right → its step is done (#101).
  function pickDaily(mode, option) {
    const picks = { ...plan.picks, [mode]: [...(plan.picks?.[mode] || []), option] }
    const id = 'quiz-' + mode
    if (quizState({ ...plan, picks }, mode).solved && !plan.done.includes(id)) toggleStep(id, planSteps(plan, library), { picks })
    else setPlan({ ...plan, picks })
  }
  // I chose this week's songs (#117): today's song steps follow, what's done stays done
  // (#214) ONE song for the chord I'm learning – it stays until it's marked on songGoal days
  function pickWeekSongs(picked) {
    const key = picked[0]
    if (!key) return
    const learn = plan.learn ? { ...plan.learn, song: key } : plan.learn
    setPlan({ ...plan, pickedSong: key, learn, canPick: false, songs: [key], done: plan.done.filter((id) => id !== 'pick-song' && !id.startsWith('song:')) })
    goTo('practice')
  }
  // ---- Points (#202): today's steps are saved per day; new points → a message with the level bar, a new level → a party ----
  const [pointsLog, setPointsLog] = usePersistentState('pointsLog', {}) // { "2026-12-02": { steps: 23, fun: ['see'] } }
  const [quizBest] = usePersistentState('quizBest', {})
  const pts = myPoints({ knownChords, learningChords, marks, practiceDays, streakWeeks: weekStreak(practiceDays, weekGoal), quizBest, pointsLog, library })
  const [pointsToast, setPointsToast] = useState(null)
  const [levelUp, setLevelUp] = useState(null)
  const why = useRef(null) // { text, at } – only points that come from MY tap get a message (not a sync from another device)
  const award = (text) => { why.current = { text, at: Date.now() } }
  const before = useRef(null)
  useEffect(() => {
    const prev = before.current
    before.current = pts
    const w = why.current
    if (!prev || inSetup || pts.total <= prev.total || !w || Date.now() - w.at > 4000) return
    if (pts.level > prev.level) { setPointsToast(null); setLevelUp(pts); return }
    // A step + the practice day can come in 2 renders → one message that adds up
    setPointsToast((t) => (t && Date.now() - t.at < 3000 ? { ...t, plus: t.plus + pts.total - prev.total, pts } : { plus: pts.total - prev.total, text: w.text, from: prev.percent, pts, at: Date.now() }))
  }, [pts.total]) // eslint-disable-line react-hooks/exhaustive-deps
  // Today's step points = the steps done now (unchecking takes them back)
  useEffect(() => {
    if (!todayPlan || inSetup) return
    const n = planSteps(todayPlan, library).filter((s) => todayPlan.done.includes(s.id)).reduce((sum, s) => sum + stepPoints(s), 0)
    const day = pointsLog[today] || {}
    if ((day.steps || 0) !== n) setPointsLog({ ...pointsLog, [today]: { ...day, steps: n } })
  }, [todayPlan, library, inSetup]) // eslint-disable-line react-hooks/exhaustive-deps
  // For-fun quiz: 10/10 → 10 points, once a day per quiz type
  function perfectRound(mode) {
    // (#214) today's "10 in a row" challenge (step 1/2 or the bonus) is done
    const ch = todayPlan && planSteps(todayPlan, library).find((s) => s.kind === 'challenge' && s.mode === mode && !todayPlan.done.includes(s.id))
    if (ch) { toggleStep(ch.id, planSteps(todayPlan, library)); return }
    const day = pointsLog[today] || {}
    if (day.fun?.includes(mode)) return
    award('Perfect round!')
    setPointsLog({ ...pointsLog, [today]: { ...day, fun: [...(day.fun || []), mode] } })
  }
  const setMarksPts = (v) => { award('Song progress'); setMarks(v) }
  const setPracticeDaysPts = (v) => { award('Practice day'); setPracticeDays(v) }

  function toggleStep(id, steps, changes = {}) {
    const done = plan.done.includes(id) ? plan.done.filter((x) => x !== id) : [...plan.done, id]
    // The new chord is practiced → it's known right away (#217, Sheer; was 'learning' until its song was learned).
    // Its song cycle still starts (learn below); unchecked → no cycle.
    if (id === 'chord' && done.includes('chord') && !knownChords.includes(plan.chord)) setChordStage(plan.chord, 'known')
    if (!plan.done.includes(id)) award(`${steps.find((s) => s.id === id)?.label || 'Step'} done`) // after setChordStage's own reason
    if (id === 'chord') changes = { ...changes, learn: done.includes('chord') ? { chord: plan.chord, date: today, song: plan.pickedSong || null, days: 0 } : null }
    // (#214) the song's last day is marked → the song is learned
    const st = steps.find((s) => s.id === id)
    if (st?.kind === 'song' && done.includes(id) && st.day >= st.of && stageOf(marks[songKey(st.song)]) !== 'known') {
      setMarks((all) => withStage(all, songKey(st.song), 'known'))
    }
    setPlan({ ...plan, ...changes, done })
    // Everything done → confetti. Today counts as a practice day after all steps, or after the number I chose (#172).
    const core = steps.filter((s) => !s.bonus) // (#214) the bonus doesn't count for the day
    const doneSteps = core.filter((s) => done.includes(s.id)).length
    const all = core.every((s) => done.includes(s.id)) && (!steps.some((s) => s.bonus) || steps.every((s) => done.includes(s.id)))
    if (all) confetti(180)
    else if (done.includes(id)) buzz('step') // a step checked (not unchecked) – #184
    if (all && done.includes(id) && !demo && !data.preview && !feedbackAsked) setTimeout(() => setRateOpen(true), 3000) // after the party
    if (done.includes(id)) askSave()
    if (all || (dayCount !== 'all' && doneSteps >= dayCount)) setPracticeDays((days) => (days.includes(today) ? days : [...days, today]))
  }

  async function importPlaylist(text, mode = 'replace') {
    let songs
    try {
      songs = parsePlaylist(text)
      if (songs.length === 0) throw new Error('empty')
    } catch {
      await askUser({ title: "This isn't a playlist file", text: 'Use the .csv file from Exportify (Spotify) or TuneMyMusic (Apple Music), or an Apple Music .txt file.', icon: 'alert', ok: 'Got it' })
      return
    }
    const adding = mode === 'add' && !noPlaylist
    const inFile = songs.length
    if (adding) {
      const mine = parsePlaylist(playlistText || defaultPlaylistText).map((s) => ({ ...s, isrc: s.isrc || data.isrcs?.[s.title + '|' + s.artist] }))
      const merged = mergePlaylists(mine, songs)
      if (merged.fresh.length === 0) {
        await askUser({ title: 'Nothing new', text: `All ${inFile} songs in this playlist are already in the app.`, icon: 'check', ok: 'Got it' })
        return
      }
      songs = merged.songs
    }
    // Show what's inside before changing the playlist (marks stay saved).
    let info = { chordData, songLinks, aliases }
    if (data.personal) {
      try {
        info = await lookupSongs(songs)
      } catch {
        await askUser({ title: "Couldn't check the chords", text: 'Check your internet connection and try again.', icon: 'alert', ok: 'Got it' })
        return
      }
    }
    const ready = buildLibrary(songs, info.chordData, info.songLinks, info.aliases).filter((s) => s.chords).length
    if (adding) {
      const now = ownLibrary.length
      const fresh = songs.length - now
      // (#272) say how many were already in the app, so it's clear nothing is added twice
      if (!(await askUser({ title: `${fresh} new ${fresh === 1 ? 'song' : 'songs'}`, text: `Found ${inFile} songs: ${inFile - fresh} are already in the app, ${fresh} ${fresh === 1 ? 'is' : 'are'} new. Add ${fresh === 1 ? 'it' : 'them'}?\nYou'll have ${songs.length} songs, ${ready} with chords.`, icon: 'plus', ok: fresh === 1 ? 'Add it' : 'Add them', cancel: 'Cancel' }))) return
      setPlaylistText(toCsv(songs))
      setTryNo((n) => n + 1) // check again even if the file is the same playlist (#137)
      return true
    }
    const question = noPlaylist ? 'Add them?' : `Replace your current playlist (${ownLibrary.length} songs)?`
    // Songs that only changed their name: move my marks / sheets / guitar choices to the new name (#53)
    const saved = new Set([marks, sheets, overrides].flatMap((x) => Object.keys(x)))
    const old = ownLibrary.map((s) => ({ ...s, isrc: s.isrc || data.isrcs?.[s.title + '|' + s.artist] }))
    const { renames, gone } = planRenames(saved, old, songs)
    const list = Object.entries(renames)
    const notes = []
    if (list.length) notes.push(`${list.length} of your marked songs have a new name – their marks will move with them.`)
    if (gone.length) notes.push(`${gone.length} marked songs aren't in this file – their marks are kept.`)
    if (!(await askUser({ title: `Found ${songs.length} songs`, text: `${ready} of them have chords.\n${question}`, list: notes,
      icon: noPlaylist ? 'plus' : 'refresh', ok: noPlaylist ? 'Add them' : 'Replace', cancel: 'Cancel' }))) return
    if (list.length) {
      setMarks(applyRenames(marks, renames))
      setSheets(applyRenames(sheets, renames))
      setOverrides(applyRenames(overrides, renames))
    }
    setPlaylistText(text)
    setTryNo((n) => n + 1) // check again even if the file is the same playlist (#137)
    return true
  }

  // (#270) Songs from the "pick your app" steps (Profile / Home) → the same checks as before; the link is remembered (#271)
  async function importFromSheet(text, meta) {
    const mode = importSheet?.mode || 'add'
    setImportSheet(null)
    window.scrollTo(0, 0)
    if (await importPlaylist(text, mode)) setPlaylistLinks((links) => rememberLink(links, meta, mode === 'add' && noPlaylist ? 'replace' : mode))
    if (meta?.capped) await offerRest()
  }
  // (#273) An Apple Music link gives only the first 300 songs (the page's limit) → offer a file for the rest.
  // The file adds only songs that aren't in the app yet, so the first 300 are never added twice.
  async function offerRest() {
    if (await askUser({ title: 'More than 300 songs?', text: 'An Apple Music link gives only the first 300 songs. To get the rest, use a file from TuneMyMusic – we add only the songs you don\'t have yet.', icon: 'plus', ok: 'Add the rest with a file', cancel: 'Not now' }))
      setImportSheet({ mode: 'add', source: 'apple', file: true })
  }
  // (#271) Update my playlist: read the saved link(s) again and add only the songs that are new. Songs removed from the
  // playlist stay in the app (Sheer: keeps marks and progress). No saved link (a file) → the steps, adding only new songs.
  async function updatePlaylist() {
    const links = (playlistLinks || []).filter((l) => l.link)
    if (!links.length) return setImportSheet({ mode: 'add', update: true })
    toast('Reading your playlist…')
    const all = []
    let capped = false
    for (const l of links) {
      try {
        const out = await fetchPlaylistCsv(l.source, l.link)
        all.push(...parsePlaylist(out.csv))
        capped ||= out.capped
      } catch (err) {
        const again = await askUser({ title: "Couldn't read your playlist", text: err.message + '\nYou can pick the playlist again – only new songs are added.', icon: 'alert', ok: 'Pick it again', cancel: 'Cancel' })
        if (again) setImportSheet({ mode: 'add', update: true })
        return
      }
    }
    if (all.length) await importPlaylist(toCsv(all), 'add')
    if (capped) await offerRest() // new songs are usually at the END of a big playlist – after the first 300
  }

  // Add one library song to my playlist (#196): its chords are already in the shared list, so a quiet check shows them
  function addSong(song) {
    const mine = parsePlaylist(playlistText || defaultPlaylistText)
    if (mine.some((s) => s.title === song.title && s.artist === song.artist)) return
    firstCheck.current = true // quiet: no "Checking songs" pill, no "Finding your chords" pop-up
    setPlaylistText(toCsv([...mine, { title: song.title, artist: song.artist }]))
    toast(`Added ${song.title}`)
  }

  const goHome = () => setPage('home')

  // New user → the welcome setup, without the tabs (#106)
  if (inSetup) {
    return (
      <Welcome
        step={noPlaylist ? Math.min(setupStep === 'done' ? 1 : setupStep || 0, 1) : setupStep}
        setStep={setSetupStep}
        name={firstName}
        setName={setFirstName}
        songs={ownLibrary}
        library={library}
        setPlaylistText={(text, meta) => {
          setSetupStep(1)
          setPlaylistText(text)
          setPlaylistLinks(text ? rememberLink([], meta, 'replace') : []) // (#271) for "Update my playlist" later
        }}
        check={check}
        level={level}
        setLevel={setLevel}
        knownChords={knownChords}
        setKnownChords={setKnownChords}
        guitar={guitar}
        setGuitar={setGuitar}
        weekGoal={weekGoal}
        setWeekGoal={setWeekGoal}
        samples={samples}
        setSamples={setSamples}
        onDone={() => { setSetupStep('done'); goTo('practice') }}
        onLogout={() => { clearDataCache(); supabase.auth.signOut() }}
      />
    )
  }

  // (#270) Replace / Add / Update → the setup's own steps (pick the app → link or file), full page with Back
  if (importSheet) {
    const t = importSheet.update ? ['Update my playlist', 'Where is your playlist? We add only the new songs'] : importSheet.mode === 'replace' ? ['Replace my playlist', 'Where is your new playlist?'] : ['Add another playlist', 'Where is it? We add only the new songs']
    return (
      <div className="page welcome">
        <div className="welcome-top"><button className="back" onClick={() => setImportSheet(null)}>← Back</button></div>
        <DialogHost /> {/* (#274) the app's own pop-ups here too (it was the browser's box) */}
        <SongsScreen songCount={0} setPlaylistText={importFromSheet} importTitle={importSheet.file ? 'Add the rest of your playlist' : t[0]} importSub={t[1]} startSource={importSheet.source || null} startFile={!!importSheet.file} />
      </div>
    )
  }

  // Which tab is lit: inside pages (song, play by chord, progress) light their parent tab.
  const parent = { song: backTo, byChord: 'practice', rhythm: 'practice', weekSongs: 'practice', progress: 'home', quiz: quizFrom }
  const tab = (parent[page] || page) === 'byChord' ? 'practice' : parent[page] || page

  // (#198) Is this page one of today's steps? Then a bar offers the next step (components/NextStep.jsx).
  const steps = todayPlan && !inSetup ? planSteps(todayPlan, library) : []
  const stepHere = steps.find((s) =>
    (page === 'quiz' && s.id === 'quiz-' + dailyQuiz) ||
    (page === 'quiz' && !dailyQuiz && s.kind === 'challenge' && s.mode === funQuiz) ||
    (page === 'rhythm' && s.kind === 'changes' && !!rhythmTab.pair) ||
    (page === 'rhythm' && s.kind === 'rhythm' && rhythmTab.pid === s.pid) ||
    (page === 'byChord' && s.kind === 'chord' && s.title === chosenChord) ||
    (page === 'song' && s.kind === 'song' && openSong && songKey(s.song) === songKey(openSong)))
  function openStep(s) {
    if (s.kind === 'pick') goTo('weekSongs')
    else if (s.kind === 'changes') goTo('rhythm', { tab: 'changes', pair: s.pair })
    else if (s.kind === 'rhythm') goTo('rhythm', { tab: s.tab, pid: s.pid })
    else if (s.kind === 'chord') goTo('byChord', s.title)
    else if (s.kind === 'challenge') goTo('quiz', 'fun-' + s.mode, 'practice')
    else if (s.kind === 'quiz') goTo('quiz', s.mode)
    else { showSong({ ...s.song, play: true }, 'practice'); window.scrollTo(0, 0) }
  }
  // (#203) today's strumming / picking step on the Rhythm page
  // step 3 or the bonus (#214). (#233) Also when Rhythm was opened from Practice (not from the step): today's undone pattern step counts
  const rhythmStep = steps.find((s) => s.kind === 'rhythm' && s.pid === rhythmTab.pid) ||
    steps.find((s) => s.kind === 'rhythm' && !todayPlan.done.includes(s.id)) || steps.find((s) => s.kind === 'rhythm')
  const patternChallenge = rhythmStep
    ? { kind: rhythmStep.tab === 'strumming' ? 'strum' : 'pick', pid: rhythmStep.pid, chord: rhythmStep.chord, goal: RHYTHM_ROUNDS, done: todayPlan.done.includes(rhythmStep.id), onDone: () => { if (!plan.done.includes(rhythmStep.id)) toggleStep(rhythmStep.id, steps) } }
    : null
  const changesStep = steps.find((s) => s.kind === 'changes' && !todayPlan.done.includes(s.id)) || steps.find((s) => s.kind === 'changes')
  const nextBar = stepHere && (
    <NextStep step={stepHere} steps={steps} done={todayPlan.done} onOpen={openStep}
      onMarkDone={() => toggleStep(stepHere.id, steps)} onAllDone={() => goTo('practice')} />
  )

  const screen = (() => {
    if (page === 'home') {
      return (
        <Home
          firstName={firstName}
          plan={inSetup ? null : todayPlan}
          onToggleStep={toggleStep}
          learningChords={learningChords}
          library={library}
          knownChords={knownChords}
          marks={marks}
          practiceDays={practiceDays}
          setPracticeDays={setPracticeDaysPts}
          streakWeeks={weekStreak(practiceDays, weekGoal)}
          weekGoal={weekGoal}
          goTo={goTo}
          onImport={demo ? null : (mode) => setImportSheet({ mode })} // hidden in the demo (#46) – it has chords only for the sample songs
          onUpdate={demo || noPlaylist ? null : updatePlaylist}
          onOpenSong={(song) => showSong(song, 'home')}
        />
      )
    }

    if (page === 'profile') {
      return <MyProfile library={library} knownChords={knownChords} learningChords={learningChords} marks={marks} practiceDays={practiceDays} streakWeeks={weekStreak(practiceDays, weekGoal)} onOpenSong={(song) => showSong(song, 'profile')} removeSamples={samples && data.personal ? () => setSamples(false) : null} firstName={firstName} onImport={demo || noPlaylist ? null : (mode) => setImportSheet({ mode })} onUpdate={demo || noPlaylist ? null : updatePlaylist} email={email} demo={demo} onExitDemo={onExitDemo} level={level} setLevel={setLevel} guitar={guitar} setGuitar={setGuitar} weekGoal={weekGoal} setWeekGoal={setWeekGoal} dayCount={dayCount} setDayCount={setDayCount} songGoal={songGoal} setSongGoal={setSongGoal} finding={finding} />
    }

    if (page === 'chords') {
      return (
        <MyChords
          library={library}
          marks={marks}
          knownChords={knownChords}
          learningChords={learningChords}
          setChordStage={setChordStage}
          goTo={goTo}
          goBack={goHome}
        />
      )
    }

    if (page === 'playlist') {
      return (
        <MyPlaylist
          searching={(!!finding && !finding.error) || (!!check && !check.failed)} // (#222) also while a new playlist is checked
          onShowSearch={() => finding && setFindNote(1)}
          addSamples={!samples && data.personal && !noPlaylist ? () => setSamples(true) : null}
          onAddSong={data.personal && !noPlaylist && !data.preview ? addSong : null}
          key={playlistFilter}
          startFilter={playlistFilter}
          goTo={goTo}
          library={library}
          knownChords={knownChords}
          marks={marks}
          setMarks={setMarksPts}
          onOpenSong={(song) => showSong(song, 'playlist')}
          goBack={goHome}
        />
      )
    }

    if (page === 'progress') {
      return (
        <MyProgress
          practiceDays={practiceDays}
          setPracticeDays={setPracticeDaysPts}
          weekGoal={weekGoal}
          setWeekGoal={setWeekGoal}
          goBack={goHome}
        />
      )
    }

    if (page === 'practice') {
      return (
        <Practice
          learningChords={learningChords}
          library={library}
          knownChords={knownChords}
          marks={marks}
          setMarks={setMarksPts}
          onOpenSong={(song) => showSong(song, 'practice')}
          goTo={goTo}
          plan={todayPlan}
          onToggleStep={toggleStep}
          goBack={goHome}
        />
      )
    }

    if (page === 'quiz') {
      return (
        <Quiz
          key={dailyQuiz || 'fun'}
          daily={dailyQuiz}
          funMode={funQuiz}
          plan={todayPlan}
          onPick={pickDaily}
          onPerfect={perfectRound}
          knownChords={knownChords}
          goTo={goTo}
          goBack={() => goTo(quizFrom)}
        />
      )
    }

    if (page === 'weekSongs') {
      return <WeekPick plan={todayPlan} library={library} knownChords={knownChords} marks={marks} onSave={pickWeekSongs} goBack={() => setPage('practice')} />
    }

    if (page === 'rhythm') {
      return <Rhythm key={JSON.stringify(rhythmTab)} start={rhythmTab.tab} patternChallenge={patternChallenge} challenge={rhythmTab.pair && changesStep ? { pair: changesStep.pair, done: todayPlan.done.includes(changesStep.id), onDone: () => { if (!plan.done.includes(changesStep.id)) toggleStep(changesStep.id, planSteps(plan, library)) } } : null} knownChords={knownChords} learningChords={learningChords} goTo={goTo} goBack={() => setPage('practice')} />
    }

    if (page === 'byChord') {
      return (
        <PlayByChord
          learningChords={learningChords}
          setChordStage={setChordStage}
          library={library}
          knownChords={knownChords}
          marks={marks}
          setMarks={setMarksPts}
          onOpenSong={(song) => showSong(song, 'byChord')}
          chord={chosenChord}
          setChord={setChosenChord}
          goBack={() => setPage('practice')}
        />
      )
    }

    if (page === 'song' && openSong) {
      return (
        <SongPage
          demo={demo}
          songStep={steps.find((s) => s.kind === 'song' && openSong && songKey(s.song) === songKey(openSong))}
          key={openSong.title + openSong.artist}
          // the latest version from the library (so a fixed link shows its new chords right away)
          song={library.find((s) => s.title === openSong.title && s.artist === openSong.artist) || openSong}
          knownChords={knownChords}
          marks={marks}
          setMarks={setMarksPts}
          goBack={() => setPage(backTo)}
        />
      )
    }

    // Pages we haven't built yet.
    return (
      <div className="page">
        <button className="back" onClick={goHome}>← Back</button>
        <h2>Coming soon: {page}</h2>
      </div>
    )
  })()

  return (
    <div className={'with-tabs' + (nextBar ? ' has-next' : '') + ((check || finding?.error || (finding && (page === 'home' || page === 'playlist'))) && !inSetup ? ' has-pill' : '')}>
      {demo && (
        <div className="demo-banner">
          <span>Demo · sample songs</span>
          {/* (#252) the way from the demo to a real account – before, only a small "Exit demo" */}
          <span className="demo-banner-btns">
            {onJoin && <button className="primary demo-join" onClick={onJoin}>Create my account</button>}
            <button className="link-btn" onClick={onExitDemo}>Exit demo</button>
          </span>
        </div>
      )}
      {screen}
      {nextBar}
      {check && (
        <div className="check-pill" role="status">{check.failed ? "Couldn't check the chords" : check.percent < 100 ? `Checking songs ${check.percent}%` : `${check.ready} songs with chords`}</div>
      )}
      {finding?.error && !check && <div className="check-pill" role="status">Couldn't search for chords now – we'll try again later</div>}
      {/* (#200) tap the pill → the progress sheet */}
      {/* (#217) only on Home and My Playlist – on every page it covered buttons (Sheer: "it shouldn't pop out so many times") */}
      {finding && !finding.error && !check && findNote === 0 && (page === 'home' || page === 'playlist') && (
        <button className="check-pill" onClick={() => setFindNote(1)}>Finding chords{finding.found ? ` · ${finding.found} found` : '…'} ›</button>
      )}
      {findNote > 0 && finding && !finding.error && <SearchProgress sheet finding={finding} onClose={() => setFindNote(0)} />}
      {pointsToast && <PointsToast toast={pointsToast} onDone={() => setPointsToast(null)} />}
      {levelUp && <LevelUp pts={levelUp} onClose={() => setLevelUp(null)} />}
      <TabBar tab={tab} goTo={goTo} />
      {saveApp && <AddToHome onClose={closeSave} />}
      {/* (#259) never on top of another pop-up: it waits until they are closed */}
      {rateOpen && !saveApp && !levelUp && !inSetup && <RateDay onClose={() => { setRateOpen(false); setFeedbackAsked(true) }} />}
      {searchDone && !inSetup && !saveApp && !levelUp && <SearchDone library={library} knownChords={knownChords} onClose={() => setSearchDone(false)} onGo={() => { setSearchDone(false); goTo('playlist', 'canPlay') }} />}
      <DialogHost />
    </div>
  )
}

function sampleLibrary() {
  const d = demoData()
  return buildLibrary(parsePlaylist(d.defaultPlaylistText), d.chordData, d.songLinks, d.aliases).map((s) => ({ ...s, sample: true }))
}
