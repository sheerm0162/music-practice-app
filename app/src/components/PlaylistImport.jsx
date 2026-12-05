import Icon from './Icon.jsx'
// Ways to bring songs (#71). (#270) Every button opens the same steps as the setup: pick the app → link or file.
// (#271) update = read my saved playlist link(s) again and add only the new songs · replace · add another playlist.
// Used at the bottom of Home and in My Profile.
export default function PlaylistImport({ onOpen, onUpdate, rows = false }) {
  // (#205) Profile: settings rows in a list, a short note under the list
  if (rows) {
    return (
      <>
        <div className="set-list">
          {onUpdate && <ImportButton row icon="refresh" label="Update my playlist" hint="Adds only the new songs" onClick={onUpdate} />}
          <ImportButton row icon="refresh" label="Replace my playlist" hint="Use another playlist instead" onClick={() => onOpen('replace')} />
          <ImportButton row icon="plus" label="Add another playlist" hint="Keeps your songs" onClick={() => onOpen('add')} />
        </div>
        <p className="set-foot">YouTube Music, Spotify or Apple Music – a link or a file.</p>
      </>
    )
  }
  return (
    <div className="import-box">
      {onUpdate && <ImportButton icon="refresh" label="Update my playlist" hint="Adds only the new songs" onClick={onUpdate} />}
      <ImportButton icon="plus" label="Add another playlist" hint="Keeps your songs and adds the new ones" onClick={() => onOpen('add')} />
      {/* (#220) the "File: TuneMyMusic…" line left Home (Sheer) – it stays in Profile */}
    </div>
  )
}

function ImportButton({ icon, label, hint, onClick, row = false }) {
  if (row) {
    return (
      <button type="button" className="set-row" onClick={onClick}>
        <span className="set-ic"><Icon name={icon} /></span>
        <span className="set-t"><b>{label}</b><span>{hint}</span></span>
        <span className="set-chev" aria-hidden="true">›</span>
      </button>
    )
  }
  return (
    <button type="button" className="import-btn" onClick={onClick}>
      <span className="import-label"><Icon name={icon} /> {label}</span>
      <span className="import-hint">{hint}</span>
    </button>
  )
}
