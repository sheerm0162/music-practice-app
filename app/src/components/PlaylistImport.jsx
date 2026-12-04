import Icon from './Icon.jsx'
import { readPlaylistFile } from '../logic/songs.js'
// Two ways to bring songs from a file (#71): update = replace my playlist · add = keep it and add the new songs.
// Used at the bottom of Home and in My Profile.
export default function PlaylistImport({ onImport, rows = false }) {
  // (#205) Profile: two settings rows in a list, the file note under the list
  if (rows) {
    return (
      <>
        <div className="set-list">
          <ImportButton row icon="refresh" label="Replace my playlist" hint="Upload a new file instead" onText={(t) => onImport(t, 'replace')} />
          <ImportButton row icon="plus" label="Add another playlist" hint="Keeps your songs" onText={(t) => onImport(t, 'add')} />
        </div>
        <p className="set-foot">Spotify file from <a href="https://exportify.net/" target="_blank" rel="noopener noreferrer">Exportify</a>, Apple Music file from <a href="https://www.tunemymusic.com" target="_blank" rel="noopener noreferrer">TuneMyMusic</a>, or an Apple Music .txt</p>
      </>
    )
  }
  return (
    <div className="import-box">
      <ImportButton icon="refresh" label="Update my playlist" hint="Replaces your songs with a new file" onText={(t) => onImport(t, 'replace')} />
      <ImportButton icon="plus" label="Add another playlist" hint="Keeps your songs and adds the new ones" onText={(t) => onImport(t, 'add')} />
      {/* (#220) the "File: TuneMyMusic…" line left Home (Sheer) – it stays in Profile */}
    </div>
  )
}

function ImportButton({ icon, label, hint, onText, row = false }) {
  // Read the file the user picked and send its text up to App.
  function handleFile(event) {
    const file = event.target.files[0]
    if (!file) return
    // (#253) also Apple Music's own Mac export (UTF-16). A file we can't read at all → '' → "This isn't a playlist file"
    readPlaylistFile(file).then(onText, () => onText(''))
    event.target.value = '' // so the same file can be picked again
  }
  if (row) {
    return (
      <label className="set-row">
        <span className="set-ic"><Icon name={icon} /></span>
        <span className="set-t"><b>{label}</b><span>{hint}</span></span>
        <span className="set-chev" aria-hidden="true">›</span>
        <input type="file" accept=".csv,.txt" onChange={handleFile} hidden />
      </label>
    )
  }
  return (
    <label className="import-btn">
      <span className="import-label"><Icon name={icon} /> {label}</span>
      <span className="import-hint">{hint}</span>
      <input type="file" accept=".csv,.txt" onChange={handleFile} hidden />
    </label>
  )
}
