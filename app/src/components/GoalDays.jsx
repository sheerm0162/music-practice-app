// Weekly goal: 1–7 practice days (used in Profile and My Progress, #83)
export default function GoalDays({ value, onChange }) {
  return (
    <div className="goal-days" role="group" aria-label="Practice days a week">
      {[1, 2, 3, 4, 5, 6, 7].map((n) => (
        <button key={n} className={value === n ? 'filter active' : 'filter'} aria-pressed={value === n} onClick={() => onChange(n)}>{n}</button>
      ))}
    </div>
  )
}
