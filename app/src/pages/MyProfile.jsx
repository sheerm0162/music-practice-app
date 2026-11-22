import { supabase } from '../supabase.js'
import { useCapoSetting } from '../settings.js'

// My Profile: how I play (capo, level, guitar) + account + about.
// Level and guitar are saved now and used later (recommendations, songs per guitar type).
const LEVELS = [
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
]
const GUITARS = [
  { id: 'classical', label: 'Classical' },
  { id: 'acoustic', label: 'Acoustic' },
  { id: 'electric', label: 'Electric' },
]

// A row of choices (one can be picked; tap again to clear).
function Choice({ options, value, onChange }) {
  return (
    <div className="filters">
      {options.map((o) => (
        <button key={o.id} className={value === o.id ? 'filter active' : 'filter'} onClick={() => onChange(value === o.id ? null : o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

const DESIGNS = [
  { id: 'playful', label: '🎨 Playful' },
  { id: 'pixel', label: '👾 Pixel' },
]

export default function MyProfile({ email, level, setLevel, guitar, setGuitar, design, setDesign }) {
  const { useCapo, setUseCapo } = useCapoSetting()

  return (
    <div className="page">
      <h2>👤 My Profile</h2>

      <h3>How I play</h3>
      <label className="switch-row">
        <input type="checkbox" checked={useCapo} onChange={(e) => setUseCapo(e.target.checked)} />
        <span>
          I play with a capo
          <span className="muted small"> – shows songs you can play with easier chords + a capo</span>
        </span>
      </label>

      <p className="muted">My level</p>
      <Choice options={LEVELS} value={level} onChange={setLevel} />

      <p className="muted">My guitar</p>
      <Choice options={GUITARS} value={guitar} onChange={setGuitar} />

      <h3>Design</h3>
      <p className="muted small">Two looks to choose from – try both.</p>
      <Choice options={DESIGNS} value={design} onChange={(v) => setDesign(v || design)} />

      <h3>Account</h3>
      <div className="row">
        <span className="muted">{email}</span>
        <button className="link-btn" onClick={() => supabase.auth.signOut()}>Log out</button>
      </div>

      <h3>About</h3>
      <p className="muted small">
        Guitar Practice v0.5 · Chord diagrams:{' '}
        <a href="https://github.com/tombatossals/chords-db" target="_blank" rel="noreferrer">chords-db</a> (MIT license) ·
        Chord pages: Tab4u / Ultimate Guitar (links only)
      </p>
    </div>
  )
}
