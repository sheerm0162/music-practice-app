// (#266) When the search for a new playlist's chords ends: "Your playlist is ready" with 3 numbers and one button
// (Sheer picked option C on the plan page, without the "Learn" line; button = "Go to my playlist page").
import { useEffect } from 'react'
import { missingChords } from '../logic/songs.js'

export default function SearchDone({ library, knownChords, onClose, onGo }) {
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  let withChords = 0, can = 0
  for (const song of library) {
    const m = missingChords(song, knownChords)
    if (m === null) continue
    withChords++
    if (m.length === 0) can++
  }
  const none = library.length - withChords
  return (
    <div className="sp-backdrop dlg-backdrop" onClick={onClose}>
      <div className="sp-sheet dlg search-done" role="dialog" aria-modal="true" aria-labelledby="sd-title" onClick={(e) => e.stopPropagation()}>
        <span className="sp-handle" aria-hidden="true" />
        <span className="sd-emoji" aria-hidden="true">🎉</span>
        <b id="sd-title" className="sd-title">Your playlist is ready</b>
        <div className="sd-nums">
          <span>{withChords} with chords</span>
          <span>{can} you can play</span>
          {none > 0 && <span>{none} no chords</span>}
        </div>
        <button className="primary sd-go" onClick={onGo}>Go to my playlist page</button>
      </div>
    </div>
  )
}
