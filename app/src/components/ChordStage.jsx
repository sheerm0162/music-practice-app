import Icon from './Icon.jsx'

// Two buttons for one chord (#104): Learning / I know it. Tap the lit one again = unmark.
export default function ChordStage({ chord, stage, setChordStage }) {
  const button = (s, icon, text) => (
    <button className={`stage-btn ${s}` + (stage === s ? ' on' : '')} aria-pressed={stage === s}
      onClick={() => setChordStage(chord, stage === s ? null : s)}>
      <Icon name={icon} size={16} /> {text}
    </button>
  )
  return (
    <div className="chord-stage">
      {button('learning', 'book', 'Learning')}
      {button('known', 'check', 'I know it')}
    </div>
  )
}
