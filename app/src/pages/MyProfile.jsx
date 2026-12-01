import Choice from '../components/Choice.jsx'
import { LevelCard, SongProgress } from '../components/MyLevel.jsx'
import BugReport from '../components/BugReport.jsx'
import { APP_VERSION } from '../buglog.js'
import { supabase } from '../supabase.js'
import { useState } from 'react'
import Hero from '../components/Hero.jsx'
import GoalDays from '../components/GoalDays.jsx'
import Mascot from '../components/Mascot.jsx'
import SearchProgress from '../components/SearchProgress.jsx'
import PlaylistImport from '../components/PlaylistImport.jsx'
import { useCapoSetting, useEasySetting } from '../settings.js'
import { downloadMyData } from '../sync.js'
import { uploadData, clearDataCache } from '../data.js'

// My Profile: how I play (capo, level, guitar) + account + about.
// Level and guitar are saved now and used later (recommendations, songs per guitar type).
const LEVELS = [
  { id: 'beginner', label: 'New to guitar' },
  { id: 'intermediate', label: 'Beginner' },
  { id: 'advanced', label: 'Not a beginner' },
]
// Steps of today's practice that count the day (#172). Default: all of them.
const DAY_COUNT = [
  { id: 'all', label: 'All steps' },
  { id: 1, label: '1 step' },
  { id: 2, label: '2 steps' },
  { id: 3, label: '3 steps' },
]
const GUITARS = [
  { id: 'classical', label: 'Classical' },
  { id: 'acoustic', label: 'Acoustic' },
  { id: 'electric', label: 'Electric' },
]

// Only on my computer (npm run dev): send the ../data files to the cloud (#45).
// Do this after fixing links / running the search tools, before `npm run deploy`.
function DevUpload() {
  const [msg, setMsg] = useState('')
  async function upload() {
    setMsg('Uploading…')
    try {
      const n = await uploadData()
      setMsg(`✓ Uploaded ${n.files} files + ${n.songs} shared songs`)
    } catch (e) {
      setMsg('✗ ' + (e.message || 'Upload failed'))
    }
  }
  // Friends' bug reports → ../bug-reports on this computer (#110)
  async function getBugs() {
    setMsg('Getting the reports…')
    try {
      const { data, error } = await supabase.from('bug_reports').select('*').order('id')
      if (error) throw error
      const res = await fetch('/api/bug-reports', { method: 'POST', body: JSON.stringify(data) })
      const out = await res.json()
      if (!out.ok) throw new Error(out.error)
      setMsg(`✓ ${out.saved} ${out.saved === 1 ? 'report' : 'reports'} saved`)
    } catch (e) {
      setMsg('✗ ' + (e.message || 'Failed'))
    }
  }
  // Songs users are missing → search Tab4u on this computer → upload (#136). Users get them the next time they open the app.
  const [search, setSearch] = useState(null) // { at, total, found, last } while it runs
  async function findChords() {
    setMsg('Getting the song list…')
    try {
      const { data, error } = await supabase.from('song_requests').select('key, title, artist, isrc').eq('searched', false).order('asked', { ascending: false }).limit(1000)
      if (error) throw error
      if (!data.length) return setMsg('✓ No new songs to search')
      const res = await fetch('/api/song-search', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ songs: data }) })
      const out = await res.json()
      if (!res.ok) throw new Error(out.error)
      setMsg('')
      setSearch({ at: 0, total: data.length, found: 0 })
      const timer = setInterval(async () => {
        const s = await fetch('/api/song-search').then((r) => r.json()).catch(() => null)
        if (!s || s.idle) return
        setSearch(s)
        if (!s.done) return
        clearInterval(timer)
        setSearch(null)
        if (s.error && !s.found) return setMsg('✗ ' + s.error)
        setMsg(`Found ${s.found} of ${s.total}. Uploading…`)
        try {
          await uploadData()
          for (const r of data) await supabase.from('song_requests').update({ searched: true }).eq('key', r.key) // one by one (#144)
          setMsg(`✓ Found chords for ${s.found} of ${s.total} songs – uploaded. Users see them the next time they open the app.${s.error ? ' (' + s.error + ')' : ''}`)
        } catch (e) {
          setMsg('✗ Upload failed: ' + (e.message || '') + ' – tap Upload data to cloud')
        }
      }, 3000)
    } catch (e) {
      setMsg('✗ ' + (e.message || 'Failed'))
    }
  }
  return (
    <>
      <h3>Developer</h3>
      <div className="row">
        <button className="link-btn" onClick={upload}>Upload data to cloud</button>
        <button className="link-btn" onClick={getBugs}>Get bug reports</button>
        <button className="link-btn" disabled={!!search} onClick={findChords}>Find chords for new songs</button>
        <span className="muted small">{msg}</span>
      </div>
      {search && (
        <p className="muted small" role="status">
          Searching Tab4u: {search.at} of {search.total} · found {search.found}{search.last ? ` · last: ${search.last}` : ''} (about 7 seconds a song – keep this page open)
        </p>
      )}
    </>
  )
}

export default function MyProfile({ library, knownChords, learningChords, marks, practiceDays, streakWeeks, onOpenSong, removeSamples, firstName, onImport, email, demo, onExitDemo, level, setLevel, guitar, setGuitar, weekGoal, setWeekGoal, dayCount, setDayCount, finding = null }) {
  const { useCapo, setUseCapo } = useCapoSetting()
  const { easy, setEasy } = useEasySetting()

  return (
    <div className="page">
      <Hero tone="violet" kicker="My Profile" dir="auto" title={firstName.trim() ? `Hi ${firstName.trim()}!` : 'Hi there!'}
        sub={[LEVELS.find((l) => l.id === level)?.label, GUITARS.find((g) => g.id === guitar)?.label && GUITARS.find((g) => g.id === guitar).label + ' guitar', `${weekGoal} days a week`].filter(Boolean).join(' · ')}
        art={<Mascot mood="happy" color="pink" size={88} />} />

      {/* (#200) the chord search is running → how far it is */}
      {finding && !finding.error && finding.total > 0 && <SearchProgress finding={finding} />}

      <LevelCard library={library} knownChords={knownChords} learningChords={learningChords} marks={marks} practiceDays={practiceDays} streakWeeks={streakWeeks} />
      <SongProgress library={library} marks={marks} knownChords={knownChords} onOpenSong={onOpenSong} />

      <section className="panel">
      <h3>How I play</h3>
      <label className="switch-row">
        <input type="checkbox" checked={useCapo} onChange={(e) => setUseCapo(e.target.checked)} />
        <span>
          I play with a capo
          <span className="muted small"> – shows songs you can play with easier chords + a capo</span>
        </span>
      </label>
      <label className="switch-row">
        <input type="checkbox" checked={easy} onChange={(e) => setEasy(e.target.checked)} />
        <span>
          Easy chords
          <span className="muted small"> – plays hard chords as the basic one (E7/G# → E, Fm6 → Fm), so more songs are playable</span>
        </span>
      </label>

      <p className="muted">My level</p>
      <Choice options={LEVELS} value={level} onChange={setLevel} />

      <p className="muted">My guitar</p>
      <Choice options={GUITARS} value={guitar} onChange={setGuitar} />

      </section>

      <section className="panel">
      <h3>My goal</h3>
      <p className="muted">Practice days a week</p>
      <GoalDays value={weekGoal} onChange={setWeekGoal} />
      {setDayCount && <>
        <p className="muted">A day counts after</p>
        <Choice options={DAY_COUNT} value={dayCount || 'all'} onChange={(v) => setDayCount(v ?? 'all')} />
      </>}
      </section>

      {onImport && (
        <section className="panel">
          <h3>My songs</h3>
          <PlaylistImport onImport={onImport} />
          {removeSamples && <button className="link-btn" onClick={removeSamples}>Remove the sample songs</button>}
        </section>
      )}

      <section className="panel">
      <h3>Account</h3>
      {demo ? (
        <div className="row">
          <span className="muted">Demo – nothing is saved to an account</span>
          <button className="link-btn" onClick={onExitDemo}>Exit demo</button>
        </div>
      ) : (
        <div className="row">
          <span className="muted">{email}</span>
          <button className="link-btn" onClick={() => { clearDataCache(); supabase.auth.signOut() }}>Log out</button>
          <button className="link-btn" onClick={downloadMyData}>Download my data</button>
        </div>
      )}

      </section>

      {!demo && (
        <section className="panel">
          <h3>Found a bug?</h3>
          <BugReport />
        </section>
      )}

      {import.meta.env.DEV && <section className="panel"><DevUpload /></section>}

      <h3>About</h3>
      <p className="muted small">
        Play Your List v{APP_VERSION} · Chord diagrams:{' '}
        <a href="https://github.com/tombatossals/chords-db" target="_blank" rel="noreferrer">chords-db</a> (MIT license) ·
        Chord pages: Tab4u (shown in the app) / Chordie, Chords-and-tabs, Ultimate Guitar (links)
      </p>
    </div>
  )
}
