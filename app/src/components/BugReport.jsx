import { useEffect, useRef, useState } from 'react'
import { supabase } from '../supabase.js'
import { bugInfo } from '../buglog.js'
import Icon from './Icon.jsx'

const MAX_SIDE = 1400 // px – readable, and small to send
const MAX_LENGTH = 880000 // characters (the database allows 900,000)

// A photo file → a small JPEG. Drawing it again also removes hidden photo details (place, camera).
async function smallJpeg(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    let side = MAX_SIDE
    for (const quality of [0.8, 0.6, 0.5, 0.4]) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight))
      const c = document.createElement('canvas')
      c.width = Math.max(1, Math.round(img.naturalWidth * k))
      c.height = Math.max(1, Math.round(img.naturalHeight * k))
      const ctx = c.getContext('2d')
      ctx.fillStyle = '#fff' // a see-through picture gets a white back
      ctx.fillRect(0, 0, c.width, c.height)
      ctx.drawImage(img, 0, 0, c.width, c.height)
      const out = c.toDataURL('image/jpeg', quality)
      if (out.length <= MAX_LENGTH) return out
      side *= 0.8
    }
    throw new Error('too big')
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Report a bug (#110): a screenshot and/or a text, then Submit. Goes to the private table "bug_reports".
export default function BugReport({ row = false }) {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [shot, setShot] = useState(null)
  const [state, setState] = useState('idle') // idle · busy · sent
  const [error, setError] = useState('')
  const pick = useRef(0)
  useEffect(() => () => { pick.current = -1 }, [])

  async function choose(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    const mine = ++pick.current
    setError('')
    try {
      const small = await smallJpeg(file)
      if (mine === pick.current) setShot(small)
    } catch {
      if (mine === pick.current) setError("Couldn't open this picture. Try another one.")
    }
  }
  async function submit(e) {
    e.preventDefault()
    if (!navigator.onLine) return setError('No internet. Your report is still here – try again later.')
    setState('busy')
    setError('')
    const { error } = await supabase.from('bug_reports').insert({ message: message.trim(), screenshot: shot, info: bugInfo() })
    if (error) {
      setState('idle')
      return setError("Couldn't send it. Please try again.")
    }
    setMessage('')
    setShot(null)
    setState('sent')
  }

  if (state === 'sent') {
    return (
      <div className={row ? 'bug-sent set-block' : 'bug-sent'} role="status">
        <p><b>Thank you!</b> Your report was sent.</p>
        <button className="link-btn" onClick={() => { setState('idle'); setOpen(true) }}>Report another bug</button>
      </div>
    )
  }
  // (#205) Profile: a settings row; the form opens under it
  if (!open && row) {
    return (
      <button className="set-row" onClick={() => setOpen(true)}>
        <span className="set-ic"><Icon name="bug" /></span>
        <span className="set-t"><b>Report a bug</b></span>
        <span className="set-chev" aria-hidden="true">›</span>
      </button>
    )
  }
  if (!open) return <button className="link-btn" onClick={() => setOpen(true)}>Report a bug</button>
  return (
    <form className={row ? 'bug-form set-block' : 'bug-form'} onSubmit={submit}>
      <textarea className="search" dir="auto" rows={4} maxLength={2000} placeholder="What happened?" aria-label="What happened?"
        value={message} onChange={(e) => setMessage(e.target.value)} />
      {shot ? (
        <div className="bug-shot">
          <img src={shot} alt="Your screenshot" />
          <button type="button" className="link-btn" onClick={() => { pick.current++; setShot(null) }}>Remove</button>
        </div>
      ) : (
        <label className="import-btn">
          <span className="import-label"><Icon name="plus" /> Add a screenshot</span>
          <input type="file" accept="image/*" className="sr-only" onChange={choose} />
        </label>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" disabled={state === 'busy' || (!message.trim() && !shot)}>{state === 'busy' ? 'Sending…' : 'Submit'}</button>
      <button type="button" className="link-btn" onClick={() => setOpen(false)}>Cancel</button>
      <p className="muted small">Also sent: your account ID, the last pages you opened, errors and your device type. Not your playlist.</p>
    </form>
  )
}
