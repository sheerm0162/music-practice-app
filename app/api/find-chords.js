// Online search for songs without chords (#137) – a Vercel function, runs on Vercel's server (free plan).
// Takes songs from the "to search" list (song_requests, filled by the app), searches Tab4u (+ Chordie / Chords-and-tabs for English, #174) (chord NAMES only, no lyrics),
// and saves what it finds in the shared chord list (song_chords). The app then shows them by itself.
//
// Who can start it:
//   • the app (POST) – any logged-in user, with THEIR missing songs' keys (#180): a few songs per call, the app calls again.
//   • Vercel Cron (GET, once a day, vercel.json) – the safety net for songs left when the app was closed.
// Needs 2 settings in Vercel (Settings → Environment Variables), added by Sheer – NEVER in the app's code:
//   SUPABASE_SERVICE_ROLE_KEY (Supabase → Project Settings → API keys → secret key) · CRON_SECRET (any long random text)
import { createClient } from '@supabase/supabase-js'
import { findSong } from './_tab4u.js'
import { findMore } from './_more.js'
import { findByArtistPage } from './_artistpage.js'
import { saveKeys, soundKeyToSave } from '../src/logic/match.js'

const SUPABASE_URL = 'https://kqsnwjtmtpkldgxmgzev.supabase.co'
const PER_CALL = { app: 6, cron: 35 } // songs per call (~4 s a song, ~15 s for an English song on the 2 other sites)
const TIME_LIMIT = { app: 45000, cron: 240000 } // ms – stop early, Vercel allows 300 s
const CHECK_KEYS = 40 // the app's songs checked per call
// (#210) The album column comes with supabase/08-search-timer.sql. Until Sheer runs it, ask without it –
// otherwise every read fails and the search would stop.
let COLS = 'key, title, artist, isrc, album'
async function read(query) {
  let r = await query(COLS)
  if (r.error && /album/i.test(r.error.message || '') && COLS.includes('album')) { COLS = 'key, title, artist, isrc'; r = await query(COLS) }
  return r
}

// One song at a time: names with ( ) , " broke the ".in(…)" list filter, so the songs were never marked
// and the same 6 were searched again and again (#144)
async function mark(db, keys, searched) {
  for (const key of keys) {
    const { error } = await db.from('song_requests').update({ searched }).eq('key', key)
    if (error) console.error('find-chords: mark failed', key, error)
  }
}

export default async function handler(req, res) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) { console.error('find-chords: no service key'); return res.status(500).json({ error: 'Server not set up yet (SUPABASE_SERVICE_ROLE_KEY missing).' }) }
  const db = createClient(SUPABASE_URL, key, { auth: { persistSession: false } })

  // Who is asking?
  let who
  const auth = req.headers.authorization || ''
  if (req.method === 'GET' && process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`) who = 'cron'
  else if (req.method === 'POST' && auth.startsWith('Bearer ')) {
    const { data, error } = await db.auth.getUser(auth.slice(7))
    if (error || !data?.user) { console.warn('find-chords: login check failed', error?.message || 'no user'); return res.status(401).json({ error: 'Log in first.' }) } // (#207) logged, so a stop shows up
    who = 'app'
  } else { console.warn('find-chords: not allowed', req.method); return res.status(401).json({ error: 'Not allowed.' }) }

  // The app sends ONLY its own missing songs (#180): each user searches their songs and stops – 5 friends importing at
  // once no longer means 5 searches through everyone's list. No keys (an old app version) → nothing to do.
  // Keys are checked one at a time (names with ( ) , " break the ".in(…)" filter, #144).
  let todo = []
  const done = [] // keys the app can drop: searched before, not in the list, or searched now
  if (who === 'app') {
    const asked = Array.isArray(req.body?.keys) ? req.body.keys.filter((k) => typeof k === 'string').slice(0, CHECK_KEYS) : []
    for (const k of asked) {
      if (todo.length >= PER_CALL.app) break
      const { data: row } = await read((c) => db.from('song_requests').select(c + ', searched').eq('key', k).maybeSingle())
      if (row && !row.searched) todo.push(row)
      else done.push(k)
    }
  } else {
    // The timer: the next songs of everyone's list (the most asked first)
    const { data, error } = await read((c) => db.from('song_requests').select(c)
      .eq('searched', false).order('asked', { ascending: false }).order('created_at').limit(PER_CALL[who]))
    if (error) { console.error('find-chords: list failed', error); return res.status(500).json({ error: error.message }) }
    todo = data
  }
  await mark(db, todo.map((s) => s.key), true) // taken, so 2 calls don't search the same song

  const start = Date.now()
  let found = 0
  let tried = 0
  let blocked = null
  for (const song of todo) {
    if (Date.now() - start > TIME_LIMIT[who]) break
    const before = tried
    try {
      // Tab4u first (+ other names, #185); Hebrew songs in English letters → the artist's Tab4u page (#185);
      // English songs Tab4u doesn't have → Chordie / Chords-and-tabs (#174)
      const hit = (await findSong(song.title, song.artist)) || (await findByArtistPage(song.title, song.artist)) ||
        (await findMore(song.title, song.artist, song.album || ''))
      tried++
      if (!hit) continue
      const { link, ...chords } = hit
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
    } catch (e) {
      console.error('find-chords: search failed for', song.key, e)
      // (#195) Only a real block stops the search (403 / 429 / 5xx / bot check / timeout). Anything else = this one song
      // failed → count it as searched and go on, so one bad page can't stop a user's whole search again.
      if (!/HTTP (403|429|5\d\d)|bot check|timeout|abort/i.test(String(e.message || e))) { if (tried === before) tried++; continue }
      blocked = String(e.message || e) // e.g. Tab4u stopped answering → stop, try again later
      break
    }
  }
  // Songs we took but didn't get to (time limit / error) go back to the list
  const left = todo.slice(tried).map((s) => s.key)
  await mark(db, left, false)
  done.push(...todo.slice(0, tried).map((s) => s.key))

  if (who === 'app') {
    console.log('find-chords app', { took: todo.length, tried, found, done: done.length, error: blocked })
    return res.status(200).json({ tried, found, done, error: blocked })
  }
  const { count } = await db.from('song_requests').select('key', { count: 'exact', head: true }).eq('searched', false)
  console.log('find-chords', who, { took: todo.length, tried, found, left: count, error: blocked })
  res.status(200).json({ tried, found, left: count ?? 0, error: blocked })
}
