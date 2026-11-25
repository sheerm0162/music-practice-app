// Two ways to bring songs from a file (#71): update = replace my playlist · add = keep it and add the new songs.
// Used at the bottom of Home and in My Profile.
export default function PlaylistImport({ onImport }) {
  return (
    <div className="import-box">
      <ImportButton label="🔄 Update my playlist" hint="Replaces your songs with a new file" onText={(t) => onImport(t, 'replace')} />
      <ImportButton label="➕ Add another playlist" hint="Keeps your songs and adds the new ones" onText={(t) => onImport(t, 'add')} />
      <p className="muted small">
        File: <a href="https://www.tunemymusic.com" target="_blank" rel="noreferrer">TuneMyMusic</a> .csv (Apple Music / Spotify) or Apple Music .txt
      </p>
    </div>
  )
}

function ImportButton({ label, hint, onText }) {
  // Read the file the user picked and send its text up to App.
  function handleFile(event) {
    const file = event.target.files[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => onText(reader.result)
    reader.readAsText(file)
    event.target.value = '' // so the same file can be picked again
  }
  return (
    <label className="import-btn">
      {label}
      <span className="import-hint">{hint}</span>
      <input type="file" accept=".csv,.txt" onChange={handleFile} hidden />
    </label>
  )
}
