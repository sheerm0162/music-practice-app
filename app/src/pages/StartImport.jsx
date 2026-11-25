import Hero from '../components/Hero.jsx'
import { Record } from '../components/Art.jsx'

// First screen for a new user (#61): no songs yet → import your own playlist.
export default function StartImport({ onImport }) {
  function handleFile(event) {
    const file = event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => onImport(reader.result)
    reader.readAsText(file)
    event.target.value = '' // so the same file can be picked again
  }
  return (
    <div className="page">
      <Hero tone="music" kicker="Welcome" title="Add your songs" sub="Bring your playlist from Apple Music or Spotify" art={<Record />} />
      <ol>
        <li>In your music app: share your playlist and copy its link</li>
        <li>
          Open <a href="https://www.tunemymusic.com" target="_blank" rel="noreferrer">TuneMyMusic</a>, choose your music app and paste the link
        </li>
        <li>Choose “Export to file” → CSV</li>
        <li>Come back here and pick the file</li>
      </ol>
      <label className="import-btn">
        Import playlist (.csv or Apple Music .txt)
        <input type="file" accept=".csv,.txt" onChange={handleFile} hidden />
      </label>
      <p className="muted small">Only you can see your playlist.</p>
    </div>
  )
}
