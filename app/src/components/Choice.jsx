// A row of choices (one can be picked; tap again to clear).
export default function Choice({ options, value, onChange }) {
  return (
    <div className="filters">
      {options.map((o) => (
        <button key={o.label} aria-pressed={value === o.id} className={value === o.id ? 'filter active' : 'filter'} onClick={() => onChange(value === o.id ? null : o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
