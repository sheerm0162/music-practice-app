import Icon from './Icon.jsx'
import { planSteps } from '../logic/today.js'

// Today's practice: tap a step to open it, tap the circle when it's done.
export default function TodayCard({ plan, library, onToggle, onOpenSong, onOpenChord }) {
  const steps = plan ? planSteps(plan, library) : []
  if (steps.length === 0) return null
  const done = steps.filter((s) => plan.done.includes(s.id)).length
  return (
    <section className="today-card">
      <div className="row today-head">
        <b>Today's practice</b>
        <span>{done === steps.length ? 'All done!' : `${done} / ${steps.length}`}</span>
      </div>
      <div className="today-bar"><span style={{ width: (done / steps.length) * 100 + '%' }} /></div>
      {steps.map((s) => {
        const isDone = plan.done.includes(s.id)
        return (
          <div key={s.id} className={isDone ? 'today-step done' : 'today-step'}>
            <button className="today-check" aria-pressed={isDone} aria-label={`${s.label} ${s.title} – done`} onClick={() => onToggle(s.id, steps)}>
              {isDone && <Icon name="check" size={16} />}
            </button>
            <button className="today-open" onClick={() => (s.kind === 'chord' ? onOpenChord(s.title) : onOpenSong({ ...s.song, play: true }))}>
              <span className="today-label">{s.label}</span>
              <span className="today-title" dir="auto">{s.title}</span>
            </button>
            <Icon name="right" size={16} />
          </div>
        )
      })}
    </section>
  )
}
