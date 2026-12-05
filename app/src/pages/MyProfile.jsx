import Icon from '../components/Icon.jsx'
import { LevelCard, SongProgress } from '../components/MyLevel.jsx'
import BugReport from '../components/BugReport.jsx'
import { APP_VERSION } from '../buglog.js'
import { supabase } from '../supabase.js'
import { useState } from 'react'
import Hero from '../components/Hero.jsx'
import Mascot from '../components/Mascot.jsx'
import SearchProgress from '../components/SearchProgress.jsx'
import PlaylistImport from '../components/PlaylistImport.jsx'
import { useCapoSetting, useEasySetting } from '../settings.js'
import { downloadMyData } from '../sync.js'
import { uploadData, clearDataCache } from '../data.js'

// My Profile: how I play (capo, level, guitar) + account + about.
// Level and guitar are saved now and used later (recommendations, songs per guitar type).
const LEVELS = [
  { id: 'beginner', label: 'New to guitar', short: 'New' },
  { id: 'intermediate', label: 'Beginner' },
  { id: 'advanced', label: 'Not a beginner' },
]
// Steps of today's practice that count the day (#172). Default: all of them.
const DAY_COUNT = [
  { id: 'all', label: 'All steps' },
  { id: 1, label: '1 step', short: '1' },
  { id: 2, label: '2 steps', short: '2' },
  { id: 3, label: '3 steps' },
]
// (#214) days to practice each song before it counts as learned
const SONG_GOALS = [2, 3, 4, 5].map((n) => ({ id: n, label: `${n} days`, short: String(n) }))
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
  // (#261) What friends do – no emails: number, nickname, joined, last active, setup, songs, chords, practice, rating.
  // Read by an admin-only database function (supabase/11-friends-activity.sql).
  const [friends, setFriends] = useState(null)
  async function getFriends() {
    setMsg('Getting the activity…')
    const { data, error } = await supabase.rpc('friends_activity')
    if (error) return setMsg('✗ ' + (/friends_activity/.test(error.message || '') ? 'Run supabase/11-friends-activity.sql in Supabase first' : error.message || 'Failed'))
    setFriends(data || [])
    setMsg(`✓ ${data.length} accounts`)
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
        <button className="link-btn" onClick={getFriends}>Friends' activity</button>
        <button className="link-btn" disabled={!!search} onClick={findChords}>Find chords for new songs</button>
        <span className="muted small">{msg}</span>
      </div>
      {friends && (
        <div className="dev-table-wrap">
          <table className="dev-table">
            <thead><tr><th>#</th><th>Name</th><th>Kind</th><th>Joined</th><th>Last active</th><th>Setup</th><th>Songs</th><th>Chords</th><th>Practice days</th><th>Last practice</th><th>Steps today</th><th>Rating</th><th>Reports</th></tr></thead>
            <tbody>
              {friends.map((f) => (
                <tr key={f.user_no}>
                  <td>{f.user_no}</td><td dir="auto">{f.name || '–'}</td><td>{f.kind}</td><td>{f.joined}</td>
                  <td>{f.last_active ? new Date(f.last_active).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–'}</td>
                  <td>{f.setup === 'done' ? 'done' : f.setup == null ? 'not started' : 'step ' + (Number(f.setup) + 1) + ' of 6'}</td>
                  <td>{f.songs ?? '–'}</td><td>{f.chords ?? 0}</td><td>{f.practice_days ?? 0}</td><td>{f.last_practice || '–'}</td><td>{f.steps_today ?? '–'}</td>
                  <td>{f.rating ? f.rating + '/5' : '–'}</td><td>{f.reports || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {search && (
        <p className="muted small" role="status">
          Searching Tab4u: {search.at} of {search.total} · found {search.found}{search.last ? ` · last: ${search.last}` : ''} (about 7 seconds a song – keep this page open)
        </p>
      )}
    </>
  )
}

export default function MyProfile({ library, knownChords, learningChords, marks, practiceDays, streakWeeks, onOpenSong, removeSamples, firstName, onImport, email, demo, onExitDemo, level, setLevel, guitar, setGuitar, weekGoal, setWeekGoal, dayCount, setDayCount, songGoal, setSongGoal, finding = null, onUpdate = null }) {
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

      {/* (#205) Settings list (Sheer approved option A, purple only): rows with an icon, switches and small pickers */}
      <section className="set-sec" aria-labelledby="set-play">
        <h3 className="set-label" id="set-play">How I play</h3>
        <div className="set-list">
          <label className="set-row">
            <span className="set-ic"><Icon name="capo" /></span>
            <span className="set-t"><b>I play with a capo</b><span>Shows songs with easier chords + a capo</span></span>
            <input type="checkbox" role="switch" className="set-switch" checked={useCapo} onChange={(e) => setUseCapo(e.target.checked)} />
          </label>
          <label className="set-row">
            <span className="set-ic set-ic-2"><Icon name="check" /></span>
            <span className="set-t"><b>Easy chords</b><span>E7/G# → E, so more songs are playable</span></span>
            <input type="checkbox" role="switch" className="set-switch" checked={easy} onChange={(e) => setEasy(e.target.checked)} />
          </label>
          <div className="set-stack">
            <div className="set-head"><span className="set-ic"><Icon name="bars" /></span><span className="set-t"><b id="set-level">My level</b></span></div>
            <Seg label="set-level" options={LEVELS} value={level} onChange={setLevel} />
          </div>
          <div className="set-stack">
            <div className="set-head"><span className="set-ic set-ic-3"><Icon name="guitar" /></span><span className="set-t"><b id="set-guitar">My guitar</b></span></div>
            <Seg label="set-guitar" options={GUITARS} value={guitar} onChange={setGuitar} />
          </div>
        </div>
      </section>

      <section className="set-sec" aria-labelledby="set-goal">
        <h3 className="set-label" id="set-goal">My goal</h3>
        <div className="set-list">
          <div className="set-stack">
            <div className="set-head"><span className="set-ic set-ic-2"><Icon name="calendar" /></span><span className="set-t"><b id="set-days">Practice days a week</b><span>{weekGoal} {weekGoal === 1 ? 'day' : 'days'} · your streak counts these</span></span></div>
            <div className="set-days" role="radiogroup" aria-labelledby="set-days">
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <button key={n} role="radio" aria-checked={weekGoal === n} className={weekGoal === n ? 'on' : ''} onClick={() => setWeekGoal(n)}>{n}</button>
              ))}
            </div>
          </div>
          {setDayCount && (
            <div className="set-stack">
              <div className="set-head"><span className="set-ic"><Icon name="steps" /></span><span className="set-t"><b id="set-count">A day counts after</b></span></div>
              <Seg label="set-count" options={DAY_COUNT} value={dayCount || 'all'} onChange={(v) => setDayCount(v ?? 'all')} />
            </div>
          )}
          {setSongGoal && (
            <div className="set-stack">
              <div className="set-head"><span className="set-ic"><Icon name="calendar" /></span><span className="set-t"><b id="set-song">Days to learn a song</b></span></div>
              <Seg label="set-song" options={SONG_GOALS} value={songGoal || 3} onChange={(v) => setSongGoal(v ?? 3)} />
            </div>
          )}
        </div>
      </section>

      {onImport && (
        <section className="set-sec" aria-labelledby="set-songs">
          <h3 className="set-label" id="set-songs">My playlist</h3>
          <PlaylistImport rows onOpen={onImport} onUpdate={onUpdate} />
          {removeSamples && <button className="link-btn" onClick={removeSamples}>Remove the sample songs</button>}
        </section>
      )}

      <section className="set-sec" aria-labelledby="set-account">
        <h3 className="set-label" id="set-account">Account</h3>
        <div className="set-list">
          {demo ? (
            <>
              <div className="set-row"><span className="set-ic"><Icon name="user" /></span><span className="set-t"><b>Demo</b><span>Nothing is saved to an account</span></span></div>
              <button className="set-row set-out" onClick={onExitDemo}><span className="set-ic"><Icon name="logout" /></span><span className="set-t"><b>Exit demo</b></span></button>
            </>
          ) : (
            <>
              <div className="set-row"><span className="set-ic"><Icon name="mail" /></span><span className="set-t"><b>Email</b><span>{email}</span></span></div>
              <button className="set-row" onClick={downloadMyData}><span className="set-ic set-ic-2"><Icon name="down" /></span><span className="set-t"><b>Download my data</b></span><span className="set-chev" aria-hidden="true">›</span></button>
              <BugReport row />
              <button className="set-row set-out" onClick={() => { clearDataCache(); supabase.auth.signOut() }}><span className="set-ic"><Icon name="logout" /></span><span className="set-t"><b>Log out</b></span></button>
            </>
          )}
        </div>
      </section>

      {import.meta.env.DEV && <section className="panel"><DevUpload /></section>}

      <details className="set-about">
        <summary>Play Your List v{APP_VERSION} · <span>Credits</span></summary>
        <p className="muted small">
          Chord diagrams:{' '}
          <a href="https://github.com/tombatossals/chords-db" target="_blank" rel="noreferrer">chords-db</a> (MIT license) ·
          Chord pages: Tab4u (shown in the app) / Chordie, Chords-and-tabs, Ultimate Guitar (links)
        </p>
      </details>
    </div>
  )
}

// (#205) A small picker: one row of options, the chosen one in purple
function Seg({ label, options, value, onChange }) {
  return (
    <div className="set-seg" role="radiogroup" aria-labelledby={label}>
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} className={value === o.id ? 'on' : ''} onClick={() => onChange(o.id)}>{o.short || o.label}</button>
      ))}
    </div>
  )
}
