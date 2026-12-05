// Sync between this device (localStorage) and my account (Supabase table "user_data").
// Decisions #23 (one row per user per item) and #24 (phone copy + cloud, cloud = main copy).
//
// How it works:
// - Every change is saved on the device right away (fast, works offline) and sent to the cloud a moment later.
// - If sending fails (no internet), the item is marked "pending" and sent again when the internet is back.
// - When the app opens: cloud data is copied to the device (cloud wins), except pending items (device wins).
// - Marks, chords and practice days are MERGED, change by change (#72): only what I changed here is applied
//   on top of the cloud, so two devices never overwrite each other. "syncBase:…" = what we had after the last sync.
// - First login with an empty account: this device's data is uploaded (the one-time move).
import { supabase } from './supabase.js'

// The items we save (same names as in localStorage).
export const SYNCED_KEYS = ['knownChords', 'songMarks', 'practiceDays', 'weekGoalDays', 'chordSheets', 'playlistText', 'useCapo', 'playerLevel', 'guitarType', 'guitarOverrides', 'todayPlan', 'firstName', 'quizBest', 'learningChords', 'setupStep', 'sampleSongs', 'easyChords', 'dayCountSteps', 'pointsLog', 'songDaysGoal', 'feedbackAsked', 'playlistLinks']

let userId = null // who is logged in (set by the login gate)
export function setSyncUser(id) {
  userId = id
}

// Another account on this device? Remove the last user's copy first, so two people's data never mix (#61).
// (Their data stays safe in their own account.) Returns true if the device was cleaned.
const FIRST = 'syncedUser'
export function cleanForUser(id) {
  const last = localStorage.getItem(FIRST)
  if (!last || last === id) return false
  for (const t of Object.values(timers)) clearTimeout(t)
  for (const key of [...SYNCED_KEYS, ...SYNCED_KEYS.map((k) => BASE + k), PENDING, FIRST]) localStorage.removeItem(key)
  return true
}

// ---- tell the screens that a saved value changed (from the cloud) ----
const listeners = new Set()
export function onSynced(fn) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
function writeLocal(key, value) {
  if (same(readLocal(key), value)) return false
  localStorage.setItem(key, JSON.stringify(value))
  listeners.forEach((fn) => fn(key, value))
  return true
}

// Same content? (the cloud may return the fields in another order)
const sorted = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v)
const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b))

// ---- merge change by change (#72) ----
const BASE = 'syncBase:'
const LISTS = ['knownChords', 'learningChords', 'practiceDays']
const MAPS = ['songMarks', 'chordSheets', 'guitarOverrides', 'todayPlan', 'quizBest', 'pointsLog']
const canMerge = (key) => LISTS.includes(key) || MAPS.includes(key)
function setBase(key, value) {
  if (canMerge(key)) localStorage.setItem(BASE + key, JSON.stringify(value))
}
// What changed from "base" to "mine", applied on top of "theirs".
function applyChanges(key, base, mine, theirs) {
  if (!canMerge(key) || theirs === undefined || theirs === null) return mine
  if (LISTS.includes(key)) {
    const removed = new Set((base || []).filter((x) => !mine.includes(x)))
    const added = mine.filter((x) => !(base || []).includes(x))
    return [...new Set([...theirs.filter((x) => !removed.has(x)), ...added])]
  }
  const out = { ...theirs }
  for (const k of new Set([...Object.keys(base || {}), ...Object.keys(mine)])) {
    if (same(base?.[k], mine[k])) continue // not changed here
    if (k in mine) out[k] = mine[k]
    else delete out[k]
  }
  return out
}

// ---- "pending" list: items that didn't reach the cloud yet ----
const PENDING = 'unsyncedKeys'
function getPending() {
  try {
    return new Set(JSON.parse(localStorage.getItem(PENDING) || '[]'))
  } catch {
    return new Set()
  }
}
function setPending(set) {
  try {
    localStorage.setItem(PENDING, JSON.stringify([...set]))
  } catch {
    /* storage blocked */
  }
}

function readLocal(key) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

// Backup: everything of mine that is saved on this device, as a file (Profile → Download my data).
export function downloadMyData() {
  const data = Object.fromEntries(SYNCED_KEYS.map((k) => [k, readLocal(k)]).filter(([, v]) => v !== undefined))
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `guitar-practice-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ---- send one item to the cloud ----
async function upload(key, value) {
  const { error } = await supabase
    .from('user_data')
    .upsert({ user_id: userId, key, value, updated_at: new Date().toISOString() })
  if (error) throw error
}

// Called after every change. Waits 1 second (a few quick changes = one save).
const timers = {}
const edits = {} // how many times each item changed on this device
export function saveToCloud(key) {
  if (!SYNCED_KEYS.includes(key) || !userId) return
  edits[key] = (edits[key] || 0) + 1
  const pending = getPending()
  pending.add(key) // pending until the cloud says OK
  setPending(pending)
  clearTimeout(timers[key])
  timers[key] = setTimeout(sendPending, 1000)
}

// Send everything that is pending. Used after changes, when the internet comes back, and on app open.
// One at a time: a second call waits for the first.
let queue = Promise.resolve()
export function sendPending() {
  queue = queue.then(sendAll, sendAll)
  return queue
}
async function sendAll() {
  if (!userId || !navigator.onLine) return // offline: try again when the internet is back (#48)
  const me = userId
  for (const key of getPending()) {
    try {
      const edit = edits[key]
      const mine = readLocal(key)
      if (mine !== undefined && mine !== null) {
        let value = mine
        if (canMerge(key)) {
          const { data, error } = await supabase.from('user_data').select('key, value').eq('key', key)
          if (error) throw error
          if (me !== userId) return
          value = applyChanges(key, readLocal(BASE + key), mine, data[0]?.value)
        }
        await upload(key, value)
        if (me !== userId) return
        setBase(key, value)
        // Changed again while sending? Keep that change too.
        if (canMerge(key)) writeLocal(key, applyChanges(key, mine, readLocal(key) ?? mine, value))
      }
      if (edits[key] !== edit) {
        clearTimeout(timers[key])
        timers[key] = setTimeout(sendPending, 1000) // the newer change is still pending
        continue
      }
      const p = getPending()
      p.delete(key)
      setPending(p)
    } catch {
      return // still offline – try again later
    }
  }
}

// ---- when the app opens / comes back to the screen ----
// Returns true if something on this device changed (so the app should reload its data).
export async function pullFromCloud() {
  if (!userId || !navigator.onLine) return false // offline: keep using the device copy (#48)
  const me = userId
  await sendPending() // my offline changes go first
  const before = { ...edits }
  const { data, error } = await supabase.from('user_data').select('key, value')
  if (error || me !== userId) return false // offline (or another user logged in meanwhile)

  const cloud = Object.fromEntries(data.map((row) => [row.key, row.value]))

  // One-time move: the FIRST time this device syncs with this account, MERGE its data into the account
  // (so it doesn't matter which device logs in first – nothing is lost).
  if (localStorage.getItem(FIRST) !== userId) {
    for (const key of SYNCED_KEYS) {
      const merged = merge(key, cloud[key], readLocal(key))
      if (merged === undefined || merged === null) continue
      if (JSON.stringify(merged) !== JSON.stringify(cloud[key])) {
        cloud[key] = merged
        await upload(key, merged).catch(() => {
          const p = getPending() // not sent → try again later
          p.add(key)
          setPending(p)
        })
      }
    }
    localStorage.setItem(FIRST, userId)
  }

  // Cloud wins (except items still pending on this device).
  const pending = getPending()
  let changed = false
  for (const [key, value] of Object.entries(cloud)) {
    if (!SYNCED_KEYS.includes(key) || pending.has(key) || edits[key] !== before[key]) continue // changed here meanwhile
    setBase(key, value)
    if (writeLocal(key, value)) changed = true
  }
  return changed
}

// Combine the account's value with this device's value (used only in the one-time move).
function merge(key, cloudValue, localValue) {
  if (localValue === undefined || localValue === null) return cloudValue
  if (cloudValue === undefined || cloudValue === null) return localValue
  if (key === 'knownChords' || key === 'practiceDays') return [...new Set([...cloudValue, ...localValue])] // both lists together
  if (key === 'songMarks' || key === 'chordSheets' || key === 'guitarOverrides') return { ...localValue, ...cloudValue } // all songs from both
  return cloudValue // weekGoalDays, playlistText: keep the account's
}
