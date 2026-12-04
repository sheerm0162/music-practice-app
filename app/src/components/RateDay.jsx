import { useState } from 'react'
import { supabase } from '../supabase.js'
import { bugInfo } from '../buglog.js'
import { toast } from '../celebrate.js'
import Icon from './Icon.jsx'

// (#259) "How was it?" – asked ONCE per account, after the first practice day with all the steps done (Sheer: stars,
// short, not bothering). A bottom card like the other pop-ups: 5 stars, one optional line, Send. "Not now" or a tap
// outside closes it for good. The answer goes to the private bug_reports table (kind: 'rating') – no new database step.
export default function RateDay({ onClose }) {
  const [stars, setStars] = useState(0)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  async function send() {
    setBusy(true)
    const text = note.trim().slice(0, 300)
    const { error } = await supabase.from('bug_reports').insert({ message: `[Rating] ${stars}/5${text ? ' – ' + text : ''}`, info: { ...bugInfo(), kind: 'rating', stars, note: text } })
    if (error) console.warn('rating not sent', error) // never bother the user with it
    toast('Thanks for telling us!')
    onClose()
  }

  return (
    <div className="sp-backdrop dlg-backdrop" onClick={onClose}>
      <div className="sp-sheet dlg rate" role="dialog" aria-modal="true" aria-labelledby="rate-title" onClick={(e) => e.stopPropagation()}>
        <span className="sp-handle" aria-hidden="true" />
        <div className="sp-row">
          <span className="sp-icon"><Icon name="star" size={22} /></span>
          <span className="sp-col">
            <b id="rate-title">How was today's practice?</b>
            <span className="muted">One tap helps us make it better.</span>
          </span>
        </div>
        <div className="rate-stars" role="radiogroup" aria-label="Your rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} role="radio" aria-checked={stars === n} aria-label={`${n} of 5 stars`} className={n <= stars ? 'on' : ''} onClick={() => setStars(n)}>
              <Icon name="star" size={34} fill={n <= stars} />
            </button>
          ))}
        </div>
        {stars > 0 && (
          <input className="search" dir="auto" maxLength={300} placeholder="Anything to add? (optional)" aria-label="Anything to add? (optional)"
            value={note} onChange={(e) => setNote(e.target.value)} />
        )}
        <div className="dlg-actions two">
          <button className="dlg-cancel" onClick={onClose}>Not now</button>
          <button className="primary" disabled={!stars || busy} onClick={send}>Send</button>
        </div>
      </div>
    </div>
  )
}
