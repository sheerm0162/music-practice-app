import { missingChords, songKey } from '../logic/songs.js'
import { ChordPick } from './Art.jsx'

// Music map (#116): my songs by how far away they are – can play now, 1 chord away (by that chord), 2 chords away, further.
const GROUPS = 8 // chord groups shown per step
const PILLS = 6 // songs shown per group

function groupBy(songs, keyOf) {
  const map = new Map()
  for (const s of songs) {
    const k = keyOf(s)
    map.set(k, [...(map.get(k) || []), s])
  }
  return [...map.entries()].sort((a, b) => b[1].length - a[1].length)
}

function Pills({ songs, onOpenSong }) {
  return (
    <div className="map-pills">
      {songs.slice(0, PILLS).map((s) => <button key={songKey(s)} className="map-pill" dir="auto" onClick={() => onOpenSong(s)}>{s.title}</button>)}
      {songs.length > PILLS && <span className="map-more">+{songs.length - PILLS}</span>}
    </div>
  )
}

export default function MusicMap({ library, knownChords, onOpenSong, onOpenChord }) {
  const by = { 0: [], 1: [], 2: [], more: [], none: [] }
  for (const song of library) {
    const m = missingChords(song, knownChords)
    if (m === null) by.none.push(song)
    else (by[m.length] || by.more).push(song)
  }
  const one = groupBy(by[1], (s) => missingChords(s, knownChords)[0])
  const two = groupBy(by[2], (s) => missingChords(s, knownChords).sort().join(' + '))
  return (
    <div className="music-map">
      <div className="map-bar" role="img" aria-label={`${by[0].length} can play, ${by[1].length} one chord away, ${by[2].length} two chords away, ${by.more.length} further`}>
        {[['now', by[0]], ['one', by[1]], ['two', by[2]], ['far', by.more]].map(([k, l]) => l.length > 0 && <span key={k} className={'map-' + k} style={{ flex: l.length }} />)}
      </div>

      <section className="map-step map-now">
        <h3><span className="map-dot" />You can play now <span className="map-n">{by[0].length}</span></h3>
        {by[0].length ? <Pills songs={by[0]} onOpenSong={onOpenSong} /> : <p className="muted small">Learn the chord below to play your first song.</p>}
      </section>

      <section className="map-step map-one">
        <h3><span className="map-dot" />1 chord away <span className="map-n">{by[1].length}</span></h3>
        {one.slice(0, GROUPS).map(([chord, songs]) => (
          <div key={chord} className="map-group">
            <button className="map-chord" onClick={() => onOpenChord(chord)} aria-label={`Learn ${chord}`}>
              <ChordPick chord={chord} size={40} />
              <span><b>Learn {chord}</b><span className="muted small">unlocks {songs.length} {songs.length === 1 ? 'song' : 'songs'}</span></span>
            </button>
            <Pills songs={songs} onOpenSong={onOpenSong} />
          </div>
        ))}
        {one.length > GROUPS && <p className="muted small">+{one.length - GROUPS} more chords</p>}
      </section>

      <section className="map-step map-two">
        <h3><span className="map-dot" />2 chords away <span className="map-n">{by[2].length}</span></h3>
        {two.slice(0, 5).map(([pair, songs]) => (
          <div key={pair} className="map-group">
            <b className="map-pair">{pair}</b>
            <Pills songs={songs} onOpenSong={onOpenSong} />
          </div>
        ))}
        {two.length > 5 && <p className="muted small">+{two.length - 5} more pairs</p>}
      </section>

      <section className="map-step map-far">
        <h3><span className="map-dot" />Further away <span className="map-n">{by.more.length}</span></h3>
        <p className="muted small">3 or more new chords.{by.none.length > 0 && ` And ${by.none.length} songs have no chords yet.`}</p>
      </section>
    </div>
  )
}
