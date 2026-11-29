import { makePlan, planFits, planSteps, weekQueue, weekSongToday } from './logic/today.js'
import { logPage } from './buglog.js'
import { quizState } from './logic/quiz.js'
import { confetti } from './celebrate.js'
import { useState, useMemo, useEffect, useContext, useRef } from 'react'
import { loadData, lookupSongs, requestMissing, saveLookup, clearDataCache } from './data.js'
import { toCsv, parsePlaylist, buildLibrary, simplifyChord, easyLibrary } from './logic/songs.js'
import { planRenames, applyRenames, resolveKey, mergePlaylists } from './logic/match.js'
import { usePersistentState, setStoragePrefix } from './storage.js'
import { isDemo, startDemo, exitDemo, demoData, DEMO_PREFIX } from './demo.js'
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
import Login from './pages/Login.jsx'
import Intro from './pages/Intro.jsx'
import AddToHome, { isStandalone, guessPhone } from './pages/AddToHome.jsx'
import Welcome from './pages/Welcome.jsx'
import MyProfile from './pages/MyProfile.jsx'
import CaseStudy from './pages/CaseStudy.jsx'
import TabBar from './components/TabBar.jsx'
import { supabase } from './supabase.js'
import { setSyncUser, cleanForUser, pullFromCloud, sendPending } from './sync.js'
import { CapoContext, GuitarContext, EasyContext } from './settings.js'
import { weekStreak, dateStr } from './logic/progress.js'
import './App.css'

// Holds the "I play with a capo" setting and shares it with every screen.
// Also holds "My guitar" + my guitar marks per song (v0.5).
function MainApp({ email, data, demo, onExitDemo }) {
  const [useCapo, setUseCapo] = usePersistentState('useCapo', false) // off by default (#36)
  const [guitar, setGuitar] = usePersistentState('guitarType', null) // classical / acoustic / electric
  const [overrides, setOverrides] = usePersistentState('guitarOverrides', {}) // { "title|artist": 'electric' | 'classical' | 'any' }
  const [easy, setEasy] = usePersistentState('easyChords', false) // off by default (#133)
  return (
    <EasyContext.Provider value={{ easy, setEasy }}>
    <CapoContext.Provider value={{ useCapo, setUseCapo }}>
      <GuitarContext.Provider value={{ guitar, overrides, setOverrides }}>
        <MainAppInner email={email} data={data} demo={demo} onExitDemo={onExitDemo} guitar={guitar} setGuitar={setGuitar} />
      </GuitarContext.Provider>
    </CapoContext.Provider>
    </EasyContext.Provider>
  )
}

// The main app: remembers which page is open and the user's data.
function MainAppInner({ email, data, demo, onExitDemo, guitar, setGuitar }) {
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

  // My own playlist (#61): ask the shared list which of my songs have chords.
  // check = { percent, ready } while it runs (null = nothing new to check); failed → tried again when the internet is back.
  const [check, setCheck] = useState(null)
  const firstCheck = useRef(true)
  // Songs without chords → the online search finds them (#137, api/find-chords.js), a few songs per call.
  // Each time it finds some, we ask the shared list again, so the chords show up by themselves.
  const [finding, setFinding] = useState(null) // { found } while it runs · { error } when it couldn't search
  const [findNote, setFindNote] = useState(0) // pop-up: "N songs – this takes a few minutes" (Sheer, #139)
  const searching = useRef(false)
  async function findMissing(text) {
    if (searching.current || !import.meta.env.PROD) return // localhost: Profile → "Find chords for new songs"
    searching.current = true
    let total = 0
    setFinding({ found: 0 })
    for (let call = 0; call < 80; call++) {
      const token = (await supabase.auth.getSession()).data.session?.access_token
      if (!token) break
      const r = await fetch('/api/find-chords', { method: 'POST', headers: { Authorization: 'Bearer ' + token } }).then((x) => x.json()).catch(() => null)
      if (!r || (r.error && !r.tried)) { // not set up / site not answering → the daily run tries again
        console.warn('find-chords stopped', r)
        setFinding({ error: true })
        await new Promise((ok) => setTimeout(ok, 6000))
        break
      }
      total += r.found
      setFinding({ found: total })
      if (r.found) {
        const d = await lookupSongs(parsePlaylist(text)).catch(() => null)
        if (d) { setFound(d); saveLookup(d.rows) }
      }
      if (!r.left) break
    }
    setFinding(null)
    searching.current = false
  }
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
      if (!data.preview) (quiet ? Promise.resolve(0) : requestMissing(parsePlaylist(playlistText), d.rows)).then((n) => {
        if (n && import.meta.env.PROD) setFindNote(n)
        findMissing(playlistText)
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
  const hasChords = library.some((s) => s.chords)
  useEffect(() => {
    if (!hasChords || inSetup) return
    if (plan?.date !== today) setPlan(makePlan(library, knownChords, marks, today, plan, learningChords))
    else if (!planFits(plan, library, knownChords)) {
      // Too hard now → new songs, but what I already did today stays done
      const fresh = makePlan(library, knownChords, marks, today, plan, learningChords)
      const ids = planSteps(fresh, library).map((s) => s.id)
      setPlan({ ...fresh, done: plan.done.filter((id) => ids.includes(id)) })
    }
    else if (planSteps(plan, library).length < 4 && !check) {
      // Made too early (songs / known chords came later, like in the welcome setup) → fill it, keep what's done
      const fresh = makePlan(library, knownChords, marks, today, { ...plan, quiz: plan.quiz?.hear ? plan.quiz : null }, learningChords)
      const ids = planSteps(fresh, library).map((s) => s.id)
      if (ids.length > planSteps(plan, library).length && plan.done.every((id) => ids.includes(id))) setPlan({ ...fresh, done: plan.done })
    }
  }, [hasChords, library, knownChords, today, plan, check, inSetup]) // eslint-disable-line react-hooks/exhaustive-deps
  const todayPlan = plan?.date === today ? plan : null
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
  function pickWeekSongs(picked) {
    const weekSongs = weekQueue(picked, library, knownChords, marks, plan.weekChord)
    const today = weekSongToday(weekSongs, plan.learn, plan.date)
    const songs = today ? [today] : []
    setPlan({ ...plan, weekSongs, weekPicked: true, songs, done: plan.done.filter((id) => id !== 'pick-song' && (!id.startsWith('song:') || songs.includes(id.slice(5)))) })
    goTo('practice')
  }
  function toggleStep(id, steps, changes = {}) {
    const done = plan.done.includes(id) ? plan.done.filter((x) => x !== id) : [...plan.done, id]
    // The new chord is practiced → its week starts (unchecked → no week)
    if (id === 'chord' && done.includes('chord') && !knownChords.includes(plan.chord)) setChordStage(plan.chord, 'learning')
    if (id === 'chord') changes = { ...changes, learn: done.includes('chord') ? { chord: plan.chord, date: today } : null }
    setPlan({ ...plan, ...changes, done })
    // Everything done → confetti, and today counts as a practice day.
    if (steps.every((s) => done.includes(s.id))) {
      confetti(180)
      setPracticeDays((days) => (days.includes(today) ? days : [...days, today]))
    }
  }

  async function importPlaylist(text, mode = 'replace') {
    let songs
    try {
      songs = parsePlaylist(text)
      if (songs.length === 0) throw new Error('empty')
    } catch {
      alert('This file does not look like a playlist. Use a TuneMyMusic .csv file or an Apple Music .txt export.')
      return
    }
    const adding = mode === 'add' && !noPlaylist
    const inFile = songs.length
    if (adding) {
      const mine = parsePlaylist(playlistText || defaultPlaylistText).map((s) => ({ ...s, isrc: s.isrc || data.isrcs?.[s.title + '|' + s.artist] }))
      const merged = mergePlaylists(mine, songs)
      if (merged.fresh.length === 0) {
        alert(`You already have all ${inFile} songs in this file.`)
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
        alert("Couldn't check the chords – check your internet connection and try again.")
        return
      }
    }
    const ready = buildLibrary(songs, info.chordData, info.songLinks, info.aliases).filter((s) => s.chords).length
    if (adding) {
      const now = ownLibrary.length
      if (!confirm(`Found ${inFile} songs, ${songs.length - now} are new.\nAdd them? You'll have ${songs.length} songs, ${ready} with chords.`)) return
      setPlaylistText(toCsv(songs))
      setTryNo((n) => n + 1) // check again even if the file is the same playlist (#137)
      return
    }
    const question = noPlaylist ? 'Add them?' : `Replace your current playlist (${ownLibrary.length} songs)?`
    // Songs that only changed their name: move my marks / sheets / guitar choices to the new name (#53)
    const saved = new Set([marks, sheets, overrides].flatMap((x) => Object.keys(x)))
    const old = ownLibrary.map((s) => ({ ...s, isrc: s.isrc || data.isrcs?.[s.title + '|' + s.artist] }))
    const { renames, gone } = planRenames(saved, old, songs)
    const list = Object.entries(renames)
    let more = ''
    if (list.length) more += `\n\n${list.length} of your marked songs have a new name – their marks will move:\n` + list.slice(0, 8).map(([f, t]) => `• ${f.replace('|', ' – ')} → ${t.replace('|', ' – ')}`).join('\n') + (list.length > 8 ? '\n…' : '')
    if (gone.length) more += `\n\n${gone.length} marked songs aren't in this file (their marks are kept).`
    if (!confirm(`Found ${songs.length} songs, ${ready} with chords.\n${question}${more}`)) return
    if (list.length) {
      setMarks(applyRenames(marks, renames))
      setSheets(applyRenames(sheets, renames))
      setOverrides(applyRenames(overrides, renames))
    }
    setPlaylistText(text)
    setTryNo((n) => n + 1) // check again even if the file is the same playlist (#137)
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
        setPlaylistText={(text) => {
          setSetupStep(1)
          setPlaylistText(text)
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

  // Which tab is lit: inside pages (song, play by chord, progress) light their parent tab.
  const parent = { song: backTo, byChord: 'practice', rhythm: 'practice', weekSongs: 'practice', progress: 'home', quiz: quizFrom }
  const tab = (parent[page] || page) === 'byChord' ? 'practice' : parent[page] || page

  const screen = (() => {
    if (page === 'home') {
      return (
        <Home
          plan={inSetup ? null : todayPlan}
          onToggleStep={toggleStep}
          learningChords={learningChords}
          library={library}
          knownChords={knownChords}
          marks={marks}
          practiceDays={practiceDays}
          setPracticeDays={setPracticeDays}
          streakWeeks={weekStreak(practiceDays, weekGoal)}
          weekGoal={weekGoal}
          goTo={goTo}
          onImport={demo ? null : importPlaylist} // hidden in the demo (#46) – it has chords only for the sample songs
          onOpenSong={(song) => showSong(song, 'home')}
        />
      )
    }

    if (page === 'profile') {
      return <MyProfile library={library} knownChords={knownChords} learningChords={learningChords} marks={marks} practiceDays={practiceDays} streakWeeks={weekStreak(practiceDays, weekGoal)} onOpenSong={(song) => showSong(song, 'profile')} removeSamples={samples && data.personal ? () => setSamples(false) : null} firstName={firstName} onImport={demo || noPlaylist ? null : importPlaylist} email={email} demo={demo} onExitDemo={onExitDemo} level={level} setLevel={setLevel} guitar={guitar} setGuitar={setGuitar} weekGoal={weekGoal} setWeekGoal={setWeekGoal} />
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
          key={playlistFilter}
          startFilter={playlistFilter}
          goTo={goTo}
          library={library}
          knownChords={knownChords}
          marks={marks}
          setMarks={setMarks}
          onOpenSong={(song) => showSong(song, 'playlist')}
          goBack={goHome}
        />
      )
    }

    if (page === 'progress') {
      return (
        <MyProgress
          practiceDays={practiceDays}
          setPracticeDays={setPracticeDays}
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
          setMarks={setMarks}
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
      return <Rhythm key={JSON.stringify(rhythmTab)} start={rhythmTab.tab} challenge={rhythmTab.pair && todayPlan?.change ? { pair: todayPlan.change, done: todayPlan.done.includes('changes'), onDone: () => { if (!plan.done.includes('changes')) toggleStep('changes', planSteps(plan, library)) } } : null} knownChords={knownChords} learningChords={learningChords} goTo={goTo} goBack={() => setPage('practice')} />
    }

    if (page === 'byChord') {
      return (
        <PlayByChord
          learningChords={learningChords}
          setChordStage={setChordStage}
          library={library}
          knownChords={knownChords}
          marks={marks}
          setMarks={setMarks}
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
          key={openSong.title + openSong.artist}
          // the latest version from the library (so a fixed link shows its new chords right away)
          song={library.find((s) => s.title === openSong.title && s.artist === openSong.artist) || openSong}
          knownChords={knownChords}
          marks={marks}
          setMarks={setMarks}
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
    <div className="with-tabs">
      {demo && (
        <div className="demo-banner">
          <span>Demo · sample songs</span>
          <button className="link-btn" onClick={onExitDemo}>Exit demo</button>
        </div>
      )}
      {screen}
      {check && (
        <div className="check-pill" role="status">{check.failed ? "Couldn't check the chords" : check.percent < 100 ? `Checking songs ${check.percent}%` : `${check.ready} songs with chords`}</div>
      )}
      {(finding?.error || (!check && finding)) && (
        <div className="check-pill" role="status">{finding.error ? "Couldn't search for chords now – we'll try again later" : `Finding chords for your songs${finding.found ? ` · ${finding.found} found` : '…'}`}</div>
      )}
      {findNote > 0 && (
        <div className="note-backdrop" onClick={() => setFindNote(0)}>
          <div className="note-box" role="dialog" aria-modal="true" aria-labelledby="find-note-title" onClick={(e) => e.stopPropagation()}>
            <h3 id="find-note-title">Finding your chords</h3>
            <p>{findNote} of your songs don't have chords yet. We're searching for them now. <b>Most show up within a few hours</b> – the search goes on even when the app is closed.</p>
            <p className="muted">Keep using the app – new chords show up by themselves.</p>
            <button className="primary" autoFocus onClick={() => setFindNote(0)}>Got it</button>
          </div>
        </div>
      )}
      <TabBar tab={tab} goTo={goTo} />
    </div>
  )
}

function sampleLibrary() {
  const d = demoData()
  return buildLibrary(parsePlaylist(d.defaultPlaylistText), d.chordData, d.songLinks, d.aliases).map((s) => ({ ...s, sample: true }))
}

const PREVIEW_DATA = { personal: true, preview: true, defaultPlaylistText: null, chordData: { songs: [] }, songLinks: {}, guitarMarks: {} }

// The login saved on this device (used only when offline and it can't be renewed).
function savedSession() {
  try {
    return JSON.parse(localStorage.getItem('sb-kqsnwjtmtpkldgxmgzev-auth-token')) || null
  } catch {
    return null
  }
}

// Sign-up open? (the /join lock, #62) – opened for friends 2026-11-29 (#161)
const JOIN_OPEN = true

// The "gate": shows the Login page until you're logged in, then gets my data from the cloud, then the app.
function App() {
  const [session, setSession] = useState(undefined) // undefined = still checking
  // /join: 'intro' slides → 'home' (phone: add to Home Screen first, #161) → 'form'. In the home-screen app: the form at once.
  const [joinStep, setJoinStep] = useState(() => (isStandalone() ? 'form' : 'intro'))
  const [ready, setReady] = useState(false) // cloud data copied to this device?
  const [data, setData] = useState(null) // song data – loaded only after login (#45)
  const [dataError, setDataError] = useState(false)
  // Demo mode (#46): no login, sample songs, saved under "demo:..." on this device only.
  const [demo, setDemo] = useState(() => {
    // /demo (#165): a direct link to the demo for the CV / GitHub – no login screen, even if someone is logged in here
    if (window.location.pathname === '/demo') {
      if (!isDemo()) startDemo()
      window.history.replaceState(null, '', '/')
    }
    const on = isDemo()
    setStoragePrefix(on ? DEMO_PREFIX : '')
    return on
  })
  const [preview] = useState(() => {
    if (!import.meta.env.DEV || isDemo() || !window.location.pathname.startsWith('/welcome')) return false
    if (window.location.search === '?new') {
      for (const key of Object.keys(localStorage)) if (key.startsWith('try:')) localStorage.removeItem(key)
      window.history.replaceState(null, '', '/welcome')
    }
    setStoragePrefix('try:')
    return true
  })
  const sample = useMemo(() => (demo ? demoData() : null), [demo])
  function tryDemo() {
    startDemo()
    setStoragePrefix(DEMO_PREFIX)
    setDemo(true)
    window.scrollTo(0, 0)
  }
  function leaveDemo() {
    exitDemo()
    setStoragePrefix('')
    setDemo(false)
  }
  const userId = session?.user?.id

  useEffect(() => {
    // Already logged in on this device?
    // Offline (#48): the login can't be renewed without internet – keep using the saved one, don't log out.
    // (Offline: open right away with the saved login – renewing it would wait ~30 seconds and fail.)
    if (!navigator.onLine) setSession(savedSession())
    supabase.auth.getSession().then(({ data }) =>
      setSession((prev) => data.session || (navigator.onLine ? null : prev ?? savedSession()))
    )
    // Listen for log in / log out.
    const { data } = supabase.auth.onAuthStateChange((event, s) =>
      setSession((prev) => (s || event === 'SIGNED_OUT' || navigator.onLine ? s : prev))
    )
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    // Log out / another user: forget the last user's data on screen (#61)
    setReady(false)
    setData(null)
    setDataError(false)
    setSyncUser(userId || null)
    if (!userId) return
    if (cleanForUser(userId)) clearDataCache()
    let on = true
    // App opens: copy my cloud data to this device (or upload it the first time) + get the song data.
    pullFromCloud().finally(() => on && setReady(true))
    loadData().then((d) => on && setData(d), () => on && setDataError(true))

    // Back to the app (e.g. switched from another app on the phone) → get changes from other devices.
    const onVisible = () => {
      if (document.visibilityState === 'visible') pullFromCloud() // the screens update by themselves (onSynced)
    }
    // Internet is back → send what was saved offline.
    const onOnline = () => sendPending()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      on = false
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
    }
  }, [userId])

  // Public case study page (#47) – no login needed.
  if (window.location.pathname.replace(/\/$/, '') === '/case-study') {
    return <CaseStudy onDemo={() => { startDemo(); window.location.href = '/' }} />
  }
  if (demo) return <MainApp key="demo" email={null} data={sample} demo onExitDemo={leaveDemo} />
  if (session === undefined) return <div className="page"><p className="muted">Loading…</p></div>
  if (!session) {
    // /join = the link for friends: the intro page first, then the sign-up form (#148). Sign-up only on my computer for now (#62).
    const onJoin = window.location.pathname.replace(/\/$/, '') === '/join'
    const next = (step) => { setJoinStep(step); window.scrollTo(0, 0) }
    if (onJoin && joinStep === 'intro') return <Intro open={JOIN_OPEN} onStart={() => next(guessPhone() ? 'home' : 'form')} onDemo={tryDemo} />
    if (onJoin && joinStep === 'home') return <AddToHome onSkip={() => next('form')} />
    return <Login onDemo={tryDemo} join={JOIN_OPEN && onJoin} canJoin={JOIN_OPEN} />
  }
  if (dataError && !data) {
    return (
      <div className="page">
        <p className="muted">Couldn't load the songs – check your internet connection.</p>
        <button className="link-btn" onClick={() => location.reload()}>Try again</button>
      </div>
    )
  }
  // My computer only: try the welcome setup without touching my account (/welcome, /welcome?new = start over)
  if (preview) return <MainApp key="preview" email={session.user.email} data={PREVIEW_DATA} />
  if (!ready || !data) return <div className="page"><p className="muted">Loading your data…</p></div>
  return <MainApp key={userId} email={session.user.email} data={data} />
}

export default App
