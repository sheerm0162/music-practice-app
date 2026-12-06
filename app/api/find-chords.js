// Online search for songs without chords (#137) – a Vercel function, runs on Vercel's server (free plan).
// Takes songs from the "to search" list (song_requests, filled by the app), searches Tab4u (+ Chordie / Chords-and-tabs for English, #174) (chord NAMES only, no lyrics),
// and saves what it finds in the shared chord list (song_chords). The app then shows them by itself.
//
// Who can start it:
//   • the app (POST) – any logged-in user, with THEIR missing songs' keys (#180): a few songs per call, the app calls again.
//   • the timer (GET) – Supabase pg_cron, every minute (#238, supabase/09-search-again.sql): new songs first; when none are
//     waiting, old misses are searched again (a better search version, or (#275) every day – up to 300 a day, longest-waiting first).
// Needs 2 settings in Vercel (Settings → Environment Variables), added by Sheer – NEVER in the app's code:
//   SUPABASE_SERVICE_ROLE_KEY (Supabase → Project Settings → API keys → secret key) · CRON_SECRET (any long random text)
//
// (#238) Faster + better: 3 songs at a time (each site keeps its own polite pace, _polite.js), two tries per song
// (_search.js), the better of 2 answers wins, and every miss saves a reason. Works before Sheer runs the SQL too:
// the new columns / functions are used only when they exist.
import { createClient } from '@supabase/supabase-js'
import { searchSong, SEARCH_VERSION } from './_search.js'
import { saveKeys, soundKeyToSave } from '../src/logic/match.js'
import { loadPauses, pausesOn, isPaused, pausedSites, newPauses } from './_polite.js'

const SUPABASE_URL = 'https://kqsnwjtmtpkldgxmgzev.supabase.co'
const PER_CALL = { app: 6, cron: 30 } // songs per call
// ms – no NEW song starts after this. The timer runs every minute: ~35 s + the last songs ≈ under a minute,
// and a lock (take_search) makes sure two timer calls never run together.
const TIME_LIMIT = { app: 40000, cron: 35000 }
const AT_ONCE = 3 // songs searched at the same time (the sites' queues keep the pace)
const CHECK_KEYS = 40 // the app's songs checked per call
const AGAIN_PER_CALL = 12 // old misses searched again per timer call (only when no new songs wait)
const BLOCK_WAIT = 15 * 60 // s – after a block, the timer waits (or as long as the site asks, Retry-After)
// (#241) A bot check ("are you a robot?") = the site wants fewer requests from us → the timer stops for 6 hours, not 15 min.
// We never try to get past a bot check.
const BOT_WAIT = 6 * 60 * 60

// The newest columns first; an older database (SQL not run yet) → fewer columns (#210 album, #238 tries)
const COLS = ['key, title, artist, isrc, album, tries', 'key, title, artist, isrc, album', 'key, title, artist, isrc']
let cols = 0
async function read(query) {
  let r = await query(COLS[cols])
  while (r.error && /column|album|tries/i.test(r.error.message || '') && cols < COLS.length - 1) { cols++; r = await query(COLS[cols]) }
  return r
}

// One song at a time: names with ( ) , " broke the ".in(…)" list filter (#144)
async function mark(db, keys, searched) {
  for (const key of keys) {
    const { error } = await db.from('song_requests').update({ searched }).eq('key', key)
    if (error) console.error('find-chords: mark failed', key, error)
  }
}
// (#238) The result of a search: when, which try, which search version, found or the reason it wasn't
let rich = true
// version (#257): a miss while a site was paused is saved one version back, so the timer searches it again after the pause
async function saveResult(db, song, found, reason, again, version = SEARCH_VERSION) {
  const now = new Date().toISOString()
  if (rich) {
    const row = { searched: true, searched_at: now, tries: (song.tries || 0) + 1, version, found, miss_reason: reason }
    if (again) row.again_at = now
    const { error } = await db.from('song_requests').update(row).eq('key', song.key)
    if (!error) return
    if (!/column/i.test(error.message || '')) { console.error('find-chords: save failed', song.key, error); return }
    rich = false // the SQL isn't run yet → the old way
  }
  await mark(db, [song.key], true)
}

export default async function handler(req, res) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) { console.error('find-chords: no service key'); return res.status(500).json({ error: 'Server not set up yet (SUPABASE_SERVICE_ROLE_KEY missing).' }) }
  const db = createClient(SUPABASE_URL, key, { auth: { persistSession: false } })
  // A warm server keeps these between calls – check the database again every call (the SQL may have been run since)
  rich = true
  cols = 0

  // Who is asking?
  let who
  const auth = req.headers.authorization || ''
  if (req.method === 'GET' && process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) who = 'cron'
  else if (req.method === 'POST' && auth.startsWith('Bearer ')) {
    const { data, error } = await db.auth.getUser(auth.slice(7))
    if (error || !data?.user) { console.warn('find-chords: login check failed', error?.message || 'no user'); return res.status(401).json({ error: 'Log in first.' }) } // (#207) logged, so a stop shows up
    who = 'app'
  } else { console.warn('find-chords: not allowed', req.method); return res.status(401).json({ error: 'Not allowed.' }) }

  // (#257) One pause per site, kept in the database (supabase/10-site-pause.sql) and obeyed by the timer AND the app's
  // searches: a paused site gets no requests, the other sites go on. No table yet (SQL not run) → the old way (a block
  // stops everything, only the timer waits). Tab4u paused = nothing to search with (it is the first step for every song).
  {
    const { data, error } = await db.from('site_pause').select('site, until, reason').gt('until', new Date().toISOString())
    loadPauses(error ? null : data || [])
    if (pausesOn() && isPaused('Tab4u')) {
      if (who === 'cron') return res.status(200).json({ skipped: 'Tab4u is paused after a block' })
      return res.status(200).json({ tried: 0, found: 0, done: [], error: 'paused: Tab4u asked us to wait' })
    }
  }

  // (#238) The timer runs every minute: only one timer call at a time, and none while we wait after a block.
  // No lock function yet (SQL not run) → go on as before.
  let locked = false
  if (who === 'cron') {
    const { data, error } = await db.rpc('take_search', { seconds: 90 })
    if (!error && !data) return res.status(200).json({ skipped: 'another search is running, or waiting after a block' })
    locked = !error
  }

  // The app sends ONLY its own missing songs (#180). Keys are checked one at a time (#144).
  let todo = []
  let again = [] // (#238) old misses searched again (timer only) – not marked "taken", the app doesn't wait for them
  const done = [] // keys the app can drop: searched before, not in the list, or searched now
  if (who === 'app') {
    const asked = Array.isArray(req.body?.keys) ? req.body.keys.filter((k) => typeof k === 'string').slice(0, CHECK_KEYS) : []
    for (const k of asked) {
      if (todo.length >= PER_CALL.app) break
      const { data: row } = await read((c) => db.from('song_requests').select(c + ', searched').eq('key', k).maybeSingle())
      if (row && !row.searched) todo.push(row)
      else if (row) done.push(k)
      else {
        // (#283) Not on the search list: the app's own add (request_songs) didn't get there (60 of Sheer's misses, 7 Dec).
        // Used to count as "done" → the phone never asked again. Now the server adds it and searches it.
        const cut = k.lastIndexOf('|')
        const song = { key: k, title: k.slice(0, cut), artist: k.slice(cut + 1) }
        if (cut < 1 || !song.artist) { done.push(k); continue }
        const { error: e } = await db.from('song_requests').insert(song)
        if (e && !/duplicate/i.test(e.message || '')) { console.error('find-chords: could not add', k, e.message); continue } // not "done" → asked again next time
        todo.push({ ...song, isrc: null, album: null, tries: 0 })
      }
    }
  } else {
    // The timer: new songs of everyone's list first (the most asked first)
    const { data, error } = await read((c) => db.from('song_requests').select(c)
      .eq('searched', false).order('asked', { ascending: false }).order('created_at').limit(PER_CALL.cron))
    if (error) { console.error('find-chords: list failed', error); return res.status(500).json({ error: error.message }) }
    todo = data
    // (#257) not while a site is paused: old misses would be searched without it (and again after the pause)
    if (!todo.length && !pausedSites().length) {
      const r = await db.rpc('search_again', { n: AGAIN_PER_CALL, ver: SEARCH_VERSION })
      if (!r.error) again = r.data || []
    }
  }
  await mark(db, todo.map((s) => s.key), true) // taken, so 2 calls don't search the same song

  const start = Date.now()
  let found = 0
  let blocked = null
  let retryAfter = 0
  const finished = new Set()
  const slow = new Set() // (#245) sites that were slow this call (for the log)
  const list = [...todo.map((s) => ({ s, again: false })), ...again.map((s) => ({ s, again: true }))]
  let next = 0
  async function worker() {
    while (next < list.length && !blocked && !(pausesOn() && isPaused('Tab4u')) && Date.now() - start < TIME_LIMIT[who]) {
      const { s: song, again: isAgain } = list[next++]
      try {
        const r = await searchSong(song)
        // (#245) a site was slow and nothing was found → not a miss: new songs go back to the list, old ones wait
        if (r.later) { slow.add(r.later.join(', ')); continue }
        if (r.hit) {
          const { link, ...chords } = r.hit
          const content = { ...chords, link: { site: link.site, url: link.url, matchedArtist: link.matchedArtist } }
          const now = new Date().toISOString()
          // Saved under all the names the app looks for: "title|artist", ISRC, cleaned name, sound key (#155)
          const rows = saveKeys(song).map((k) => ({ key: k, content, updated_at: now }))
          const { error: e } = await db.from('song_chords').upsert(rows)
          if (e) throw e
          // Sound key (#155) only if no other song has it yet (never overwrite)
          const sk = soundKeyToSave(song)
          if (sk) await db.from('song_chords').upsert({ key: sk, content, updated_at: now }, { onConflict: 'key', ignoreDuplicates: true })
          found++
        }
        await saveResult(db, song, !!r.hit, r.reason, isAgain, r.paused ? SEARCH_VERSION - 1 : SEARCH_VERSION)
        finished.add(song.key)
        if (r.block) blocked = r.block // found it, but a site blocked us on the way → stop after this song
      } catch (e) {
        console.error('find-chords: search failed for', song.key, e)
        // (#195) Only a real block stops the search (403 / 429 / 503 / bot check). Anything else = this one song failed →
        // count it as searched and go on. (#245) Slow sites (timeouts, 5xx) never get here – searchSong skips them.
        if (!/HTTP (403|429|503)|bot check/i.test(String(e.message || e))) {
          await saveResult(db, song, false, 'error', isAgain)
          finished.add(song.key)
          continue
        }
        blocked = String(e.message || e) // e.g. Tab4u stopped answering → stop, try again later
        retryAfter = Math.max(retryAfter, e.retryAfter || 0)
      }
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker))

  // NEW songs we took but didn't get to (time limit / block) go back to the list
  await mark(db, todo.filter((s) => !finished.has(s.key)).map((s) => s.key), false)
  done.push(...todo.filter((s) => finished.has(s.key)).map((s) => s.key))
  // The lock: free it for the next minute – or keep it while we wait after a block (as long as the site asked, ≥ 15 min)
  const wait = !blocked ? 0 : /bot check/i.test(blocked) ? BOT_WAIT : Math.max(BLOCK_WAIT, retryAfter)
  if (locked) await db.rpc('hold_search', { seconds: wait })
  // (#257) sites that blocked us during this call → their pause is saved for every later call (timer and app)
  if (newPauses().length) {
    const { error } = await db.from('site_pause').upsert(newPauses().map((r) => ({ ...r, set_at: new Date().toISOString() })))
    if (error) console.error('find-chords: pause not saved', error)
    else console.warn('find-chords: site paused', newPauses().map((r) => `${r.site} until ${r.until} (${r.reason})`).join('; '))
  }
  if (pausesOn() && isPaused('Tab4u') && !blocked) blocked = 'paused: Tab4u asked us to wait'

  const tried = finished.size
  const took = Date.now() - start
  if (who === 'app') {
    console.log('find-chords app', { took: todo.length, tried, found, done: done.length, ms: took, error: blocked, slow: [...slow].join('; ') || undefined, paused: pausedSites().join(', ') || undefined })
    return res.status(200).json({ tried, found, done, error: blocked })
  }
  const { count } = await db.from('song_requests').select('key', { count: 'exact', head: true }).eq('searched', false)
  console.log('find-chords', who, { took: todo.length, again: again.length, tried, found, left: count, ms: took, error: blocked, slow: [...slow].join('; ') || undefined, paused: pausedSites().join(', ') || undefined })
  res.status(200).json({ tried, found, again: again.length, left: count ?? 0, error: blocked })
}
