// The app's own pop-up (#173) instead of the browser's alert() / confirm().
// askUser({ title, text, ok, cancel, icon, list }) → Promise<true | false>. No cancel → a simple message (like alert).
// (#223) A bottom card like the other pop-ups (Sheer: "design all the pop-ups better, phone size"): handle, icon + title,
// short text, buttons side by side at the bottom (easy to reach with a thumb).
import { useEffect, useState } from 'react'
import Icon from './Icon.jsx'

let show = null

export function askUser(d) {
  return new Promise((resolve) => (show ? show({ ...d, resolve }) : resolve(window.confirm(d.text))))
}

export default function DialogHost() {
  const [d, setD] = useState(null)
  useEffect(() => { show = setD; return () => { show = null } }, [])
  useEffect(() => {
    if (!d) return
    const esc = (e) => { if (e.key === 'Escape') close(false) }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }) // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return null
  function close(answer) { setD(null); d.resolve(answer) }
  const [first, ...rest] = (d.text || '').split('\n')
  return (
    <div className="sp-backdrop dlg-backdrop" onClick={() => close(false)}>
      <div className="sp-sheet dlg" role={d.cancel ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-text" onClick={(e) => e.stopPropagation()}>
        <span className="sp-handle" aria-hidden="true" />
        <div className="sp-row">
          <span className={'sp-icon' + (d.icon === 'alert' ? ' dlg-warn' : '')}><Icon name={d.icon || 'info'} size={22} /></span>
          <span className="sp-col">
            <b id="dlg-title">{d.title}</b>
            {first && <span id="dlg-text" className="muted">{first}</span>}
          </span>
        </div>
        {rest.filter(Boolean).map((line) => <p key={line} className="dlg-line">{line}</p>)}
        {d.list?.length > 0 && <ul className="dlg-list">{d.list.map((x) => <li key={x}>{x}</li>)}</ul>}
        <div className={'dlg-actions' + (d.cancel ? ' two' : '')}>
          {d.cancel && <button className="dlg-cancel" onClick={() => close(false)}>{d.cancel}</button>}
          <button className="primary" autoFocus onClick={() => close(true)}>{d.ok || 'OK'}</button>
        </div>
      </div>
    </div>
  )
}
