import { useState, useEffect, useRef } from 'react'
import { saveToCloud } from './sync.js'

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
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value))
    } catch {
      // Storage blocked (e.g. private window) – the app still works, just won't remember.
    }
    // Send to the cloud only real changes (not the first load).
    if (firstRun.current) firstRun.current = false
    else if (!prefix) saveToCloud(key) // the demo is never sent to the cloud
  }, [key, value])

  return [value, setValue]
}
