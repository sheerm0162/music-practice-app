import { useState, useEffect, useRef } from 'react'
import { saveToCloud, onSynced } from './sync.js'

// Demo mode (#46) saves under "demo:..." so it never touches a real user's data on this device.
let prefix = ''
export function setStoragePrefix(p) {
  prefix = p
}

// Like useState, but also saves the value in the browser (localStorage),
// so it is still there after a refresh – and sends it to my account (sync.js).
export function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(prefix + key)
      return saved !== null ? JSON.parse(saved) : initialValue
    } catch {
      return initialValue
    }
  })

  const firstRun = useRef(true)
  useEffect(() => {
    const text = JSON.stringify(value)
    let changed = true
    try {
      changed = localStorage.getItem(prefix + key) !== text
      if (changed) localStorage.setItem(prefix + key, text)
    } catch {
      // Storage blocked (e.g. private window) – the app still works, just won't remember.
    }
    // Send to the cloud only real changes (not the first load, not a value that came from the cloud).
    if (firstRun.current) firstRun.current = false
    else if (changed && !prefix) saveToCloud(key) // the demo is never sent to the cloud
  }, [key, value])

  // New value from the cloud (changed on another device) → show it (#72)
  useEffect(() => onSynced((k, v) => { if (k === key && !prefix) setValue(v) }), [key])

  return [value, setValue]
}
