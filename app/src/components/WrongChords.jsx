import { useState } from 'react'
import { supabase } from '../supabase.js'
import { bugInfo } from '../buglog.js'
import { songKey } from '../logic/songs.js'

// (#211) "Wrong chords?" on the song page: a friend tells us a song got the wrong chords (or none),
// with an optional link to the right page. It goes to the private bug_reports table (no new database step),
// and Sheer fixes it with Fix link on the computer. Remembered on this phone so the button says "Sent".
const SENT = 'wrongChordsSent'
const REASONS = [
  { id: 'other-song', label: "It's a different song" },
  { id: 'chords-wrong', label: 'The chords sound wrong' },
  { id: 'other', label: 'Something else' },
]
const sentKeys = () => { try { return JSON.parse(localStorage.getItem(SENT) || '[]') } catch { return [] } }

export default function WrongChords({ song }) {
  const key = songKey(song)
  const has = !!song.chords
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState(has ? '' : 'missing')
  const [note, setNote] = useState('')
  const [state, setState] = useState(sentKeys().includes(key) ? 'sent' : '') // '' | 'busy' | 'sent' | 'error'

  async function send() {
    setState('busy')
    const why = reason === 'missing' ? 'No chords – here is where to find them' : REASONS.find((r) => r.id === reason)?.label
    const message = `[Wrong chords] ${song.title} – ${song.artist}\n${why}${note.trim() ? '\n' + note.trim() : ''}`
    const info = { ...bugInfo(), kind: 'wrong-chords', key, reason, note: note.trim(), url: song.url || null, chords: song.chords || null }
    const { error } = await supabase.from('bug_reports').insert({ message: message.slice(0, 2000), info })
    if (error) { console.warn('wrong chords report failed', error); setState('error'); return }
    try { localStorage.setItem(SENT, JSON.stringify([...sentKeys(), key].slice(-500))) } catch { /* fine */ }
    setState('sent')
    setOpen(false)
  }

  if (state === 'sent') return <p className="muted small">Thanks! We got your note about this song and will check it.</p>
  if (!open) {
    return (
      <p className="muted small">
        {has ? 'Not the right chords? ' : 'Know where the chords are? '}
        <button className="link-btn inline" onClick={() => setOpen(true)}>{has ? 'Tell us' : 'Send us the link'}</button>
      </p>
    )
  }
  return (
    <div className="panel wrong-box">
      <b>{has ? 'What is wrong?' : 'Where are the chords?'}</b>
      {has && (
        <div className="chip-row" role="radiogroup" aria-label="What is wrong">
          {REASONS.map((r) => (
            <button key={r.id} role="radio" aria-checked={reason === r.id} className={reason === r.id ? 'chip on' : 'chip'} onClick={() => setReason(r.id)}>{r.label}</button>
          ))}
        </div>
      )}
      <input className="search" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500}
        placeholder={has ? 'A link to the right chords, or a few words (optional)' : 'A link to a chord page for this song'} />
      <div className="fix-box">
        <button className="primary" disabled={state === 'busy' || !reason || (!has && !note.trim())} onClick={send}>{state === 'busy' ? 'Sending…' : 'Send'}</button>
        <button className="link-btn" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      {state === 'error' && <p className="error">Couldn't send it now. Try again, or use Report a bug in Profile.</p>}
    </div>
  )
}
