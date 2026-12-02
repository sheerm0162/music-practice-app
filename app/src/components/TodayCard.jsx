import Icon from './Icon.jsx'
import { planSteps } from '../logic/today.js'

// Today's practice: tap a step to open it, tap the circle when it's done.
export default function TodayCard({ plan, library, onToggle, onOpenSong, onOpenChord, onOpenQuiz, onOpenChanges, onOpenRhythm, onPickSongs, onCollapse }) {
  const steps = plan ? planSteps(plan, library) : []
  if (steps.length === 0) return null
  const done = steps.filter((s) => plan.done.includes(s.id)).length
  return (
    <section className="today-card">
      <div className="hero-top">
        <div className="streak-text">
          <span className="card-kicker">Today's practice</span>
          <b className="today-big">{done === steps.length ? 'All done!' : done === 0 ? 'Ready to play?' : 'Keep going!'}</b>
        </div>
        <Ring done={done} total={steps.length} />
        {/* On Home: the same arrow that opened the card closes it (#125) */}
        {onCollapse && <button className="today-collapse" aria-label="Close today's practice" aria-expanded="true" onClick={onCollapse}><Icon name="right" size={20} className="turned-up" /></button>}
      </div>
      {steps.map((s) => {
        const isDone = plan.done.includes(s.id)
        const open = () => (s.kind === 'pick' ? onPickSongs() : s.kind === 'changes' ? onOpenChanges(s.pair) : s.kind === 'rhythm' ? onOpenRhythm?.(s.tab, s.pid) : s.kind === 'chord' ? onOpenChord(s.title) : s.kind === 'challenge' ? onOpenQuiz('fun-' + s.mode) : s.kind === 'quiz' ? onOpenQuiz(s.mode) : onOpenSong({ ...s.song, play: true }))
        return (
          <div key={s.id} className={(isDone ? 'today-step done' : 'today-step') + (s.bonus ? ' bonus' : '')}>
            <button className="today-check" aria-pressed={isDone} aria-label={`${s.label} ${s.title} – done`} // the quiz mark comes only from a right answer
              onClick={() => (s.kind === 'quiz' || s.kind === 'pick' || s.kind === 'challenge' ? open() : onToggle(s.id, steps))}>
              {isDone && <Icon name="check" size={16} />}
            </button>
            <button className="today-open" onClick={open}>
              <span className="today-label">{s.label}</span>
              <span className="today-title" dir="auto">{s.title}</span>
            </button>
            {s.change ? <button className="link-btn today-change" onClick={onPickSongs}>Change</button> : <Icon name="right" size={16} />}
          </div>
        )
      })}
    </section>
  )
}

// A circle that fills up as the steps are done
function Ring({ done, total }) {
  const round = 2 * Math.PI * 30
  return (
    <svg className="art" viewBox="0 0 76 76" width="76" height="76" role="img" aria-label={`${done} of ${total} done`}>
      <circle cx="38" cy="38" r="30" fill="none" stroke="#fff" strokeWidth="9" opacity="0.2" />
      <circle className="ring-fill" cx="38" cy="38" r="30" fill="none" stroke="#ffd75e" strokeWidth="9" strokeLinecap="round" strokeDasharray={`${(done / total) * round} ${round}`} transform="rotate(-90 38 38)" opacity={done ? 1 : 0} />
      <text x="38" y="45" textAnchor="middle" fontSize="20" fontWeight="900" fill="#fff">{done}/{total}</text>
    </svg>
  )
}
