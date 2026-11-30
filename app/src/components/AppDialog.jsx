// The app's own pop-up (#173) instead of the browser's alert() / confirm().
// askUser({ title, text, ok, cancel }) → Promise<true | false>. No cancel → a simple message (like alert).
import { useEffect, useState } from 'react'

let show = null

export function askUser(d) {
  return new Promise((resolve) => (show ? show({ ...d, resolve }) : resolve(window.confirm(d.text))))
}

export default function DialogHost() {
  const [d, setD] = useState(null)
  useEffect(() => { show = setD; return () => { show = null } }, [])
  if (!d) return null
  const close = (answer) => { setD(null); d.resolve(answer) }
  return (
    <div className="note-backdrop" onClick={() => close(false)}>
      <div className="note-box" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        {d.title && <h3>{d.title}</h3>}
        {d.text && <p style={{ whiteSpace: 'pre-line' }}>{d.text}</p>}
        {d.list?.length > 0 && <ul className="muted small" style={{ textAlign: 'left', margin: '0 0 12px', paddingLeft: 18 }}>{d.list.map((x) => <li key={x}>{x}</li>)}</ul>}
        <div className="row" style={{ justifyContent: 'center', gap: 12 }}>
          {d.cancel && <button className="link-btn" onClick={() => close(false)}>{d.cancel}</button>}
          <button className="primary" autoFocus onClick={() => close(true)}>{d.ok || 'OK'}</button>
        </div>
      </div>
    </div>
  )
}
