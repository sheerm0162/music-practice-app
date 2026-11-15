import { useState, useEffect } from 'react'

// Like useState, but also saves the value in the browser (localStorage),
// so it is still there after a refresh.
export function usePersistentState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key)
      return saved !== null ? JSON.parse(saved) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage blocked (e.g. private window) – the app still works, just won't remember.
    }
  }, [key, value])

  return [value, setValue]
}
