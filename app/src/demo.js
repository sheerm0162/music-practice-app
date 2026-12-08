// Demo mode (#46): "Try the demo" on the login page – no account, no email.
// 33 sample songs (chord names + links only, tools/make_demo.py) and a ready-made start
// (5 chords known, a 2-week streak) so a visitor sees every part of the app right away.
// Saved only on this device under "demo:..." keys – never sent to the cloud, never mixed with real data.
import demoFiles from './demo/demo-data.json'
import { buildData } from './data.js'
import { dateStr } from './logic/progress.js'

const FLAG = 'demoMode'
const PREFIX = 'demo:'
export const DEMO_PREFIX = PREFIX

export function isDemo() {
  try {
    return localStorage.getItem(FLAG) === '1'
  } catch {
    return false
  }
}

export function demoData() {
  return buildData(demoFiles)
}

// The visitor's starting point
function startState() {
  // practiced 3 days in each of the last 2 weeks + today → "2-week streak"
  const days = []
  const sunday = new Date()
  sunday.setDate(sunday.getDate() - sunday.getDay())
  for (const weeksAgo of [1, 2]) {
    for (const day of [1, 3, 5]) {
      const d = new Date(sunday)
      d.setDate(d.getDate() - 7 * weeksAgo + day)
      days.push(dateStr(d))
    }
  }
  days.push(dateStr())
  return {
    knownChords: ['G', 'C', 'D', 'Em', 'Am'],
    songMarks: {
      'Brown Eyed Girl|Van Morrison': { known: true },
      'Riptide|Vance Joy': { wish: true },
      'Let It Be|The Beatles': { wish: true },
      'Creep|Radiohead': { wish: true },
      'Wonderwall|Oasis': { wish: true },
      'Stand by Me|Ben E. King': { wish: true },
    },
    practiceDays: days,
    weekGoalDays: 3,
    playerLevel: 'beginner',
    guitarType: 'acoustic',
  }
}

export function startDemo() {
  exitDemo() // always a fresh start
  for (const [key, value] of Object.entries(startState())) localStorage.setItem(PREFIX + key, JSON.stringify(value))
  localStorage.setItem(FLAG, '1')
}

export function exitDemo() {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key)
    localStorage.removeItem(FLAG)
  } catch {
    /* storage blocked */
  }
}
