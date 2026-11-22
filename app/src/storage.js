import { useState, useEffect, useRef } from 'react'
import { saveToCloud } from './sync.js'

// Like useState, but also saves the value in the browser (localStorage),
// so it is still there after a refresh – and sends it to my account (sync.js).
export function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved !== null ? JSON.parse(saved) : initialValue
    } catch {
      return initialValue
    }
  })

  const firstRun = useRef(true)
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage blocked (e.g. private window) – the app still works, just won't remember.
    }
    // Send to the cloud only real changes (not the first load).
    if (firstRun.current) firstRun.current = false
    else saveToCloud(key)
  }, [key, value])

  return [value, setValue]
}
