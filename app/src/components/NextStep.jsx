import Icon from './Icon.jsx'

// (#198) On a page that is one of today's steps: when it's done, a bar above the tabs opens the next step –
// no need to go Back to the list (Sheer's phone test). Chord / song / rhythm steps have no "done" moment on their page → "Mark it done".
// (#208) Slim white bar (Sheer picked B): a ring with today's progress, short text, only the button is purple.
// step = this page's step · steps = all today's steps · done = today's done ids
export default function NextStep({ step, steps, done, onOpen, onMarkDone, onAllDone }) {
  if (!step) return null
  const isDone = done.includes(step.id)
  const count = steps.filter((s) => done.includes(s.id)).length
  if (!isDone) {
    if (!['chord', 'song', 'rhythm'].includes(step.kind)) return null // quizzes and changes finish by themselves (rhythm too, after 8 rounds – or mark it)
    return <Bar count={count} total={steps.length} kicker="Today's practice" text="Done with this? Mark it done" icon="check" onClick={onMarkDone} />
  }
  const at = steps.findIndex((s) => s.id === step.id)
  const next = [...steps.slice(at + 1), ...steps.slice(0, at)].find((s) => !done.includes(s.id))
  if (!next) return <Bar count={count} total={steps.length} kicker="Today's practice" text="All done for today!" icon="right" onClick={onAllDone} />
  return <Bar count={count} total={steps.length} kicker="Done! Up next" text={nextText(next)} icon="right" onClick={() => onOpen(next)} />
}

// A short name for the next step: "Learn D", "See quiz", "Chord changes · D ↔ G", "Picking · Bass + pinch", or the song
function nextText(s) {
  if (s.kind === 'chord') return `Learn ${s.title}`
  if (s.kind === 'quiz') return s.label
  if (s.kind === 'challenge') return s.label.replace('Bonus · ', 'Bonus: ') + ' · 10 in a row'
  if (s.kind === 'changes') return `Chord changes · ${s.title}`
  if (s.kind === 'rhythm') return `${s.label.split(' · ')[0]} · ${s.title}`
  return s.title
}

function Bar({ count, total, kicker, text, icon, onClick }) {
  const r = 16
  const len = 2 * Math.PI * r
  const part = total ? count / total : 0
  return (
    <button className="next-step" onClick={onClick}>
      <svg className="next-ring" viewBox="0 0 40 40" width="40" height="40" role="img" aria-label={`${count} of ${total} steps done today`}>
        <circle cx="20" cy="20" r={r} fill="none" className="next-ring-bg" strokeWidth="5" />
        {part > 0 && <circle cx="20" cy="20" r={r} fill="none" className="next-ring-fg" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={`${len * part} ${len}`} transform="rotate(-90 20 20)" />}
        <text x="20" y="24" textAnchor="middle" fontSize="11" fontWeight="900">{count}/{total}</text>
      </svg>
      <span className="next-col">
        <span className="next-kicker">{kicker}</span>
        <b dir="auto">{text}</b>
      </span>
      <span className="next-icon"><Icon name={icon} size={20} /></span>
    </button>
  )
}
