import Icon from './Icon.jsx'

// (#198) On a page that is one of today's steps: when it's done, a bar above the tabs opens the next step –
// no need to go Back to the list (Sheer's phone test). Chord / song steps have no "done" moment on their page → "Mark done".
// step = this page's step · steps = all today's steps · done = today's done ids
export default function NextStep({ step, steps, done, onOpen, onMarkDone, onAllDone }) {
  if (!step) return null
  const isDone = done.includes(step.id)
  if (!isDone) {
    if (!['chord', 'song', 'rhythm'].includes(step.kind)) return null // quizzes and changes finish by themselves (rhythm too, after 8 rounds – or mark it)
    return (
      <button className="next-step" onClick={onMarkDone}>
        <span className="next-col">
          <span className="next-kicker">Today's practice</span>
          <b>Done with this? Mark it done</b>
        </span>
        <span className="next-icon"><Icon name="check" size={20} /></span>
      </button>
    )
  }
  const at = steps.findIndex((s) => s.id === step.id)
  const next = [...steps.slice(at + 1), ...steps.slice(0, at)].find((s) => !done.includes(s.id))
  if (!next) {
    return (
      <button className="next-step" onClick={onAllDone}>
        <span className="next-col">
          <span className="next-kicker">Today's practice</span>
          <b>All done for today!</b>
        </span>
        <span className="next-icon"><Icon name="right" size={20} /></span>
      </button>
    )
  }
  return (
    <button className="next-step" onClick={() => onOpen(next)}>
      <span className="next-col">
        <span className="next-kicker">Next · {next.label}</span>
        <b dir="auto">{next.title}</b>
      </span>
      <span className="next-icon"><Icon name="right" size={20} /></span>
    </button>
  )
}
