import { stageOf } from '../logic/songbook.js'
import { useState } from 'react'
import { missingChords, songKey, nextChordsToLearn, unlockText } from '../logic/songs.js'
import { bestCapo } from '../logic/capo.js'
import { useCapoSetting, useEasySetting } from '../settings.js'
import Hero from '../components/Hero.jsx'
import { Record } from '../components/Art.jsx'
import MusicMap from '../components/MusicMap.jsx'
import SongRow, { SWIPE_HELP } from '../components/SongRow.jsx'
import LibrarySuggestions from '../components/LibrarySuggestions.jsx'

// More filters (all songs / can play / not yet / no chords = the colored numbers on top, #84).
const FILTERS = [
  { id: 'chords', label: 'With chords' },
  { id: 'capo', label: 'With capo' },
  { id: 'wish', label: 'Wishlist' },
  { id: 'learning', label: 'Learning' },
  { id: 'known', label: 'Learned' },
]

export default function MyPlaylist({ onAddSong = null, addSamples = null, searching = false, startFilter = 'chords', goTo, library, knownChords, marks, setMarks, onOpenSong, goBack }) {
  const [filter, setFilter] = useState(startFilter)
  const [search, setSearch] = useState('')
  const [view, setView] = useState('list') // 'list' or 'map' (#116)
  const [more, setMore] = useState(false) // library suggestions open (#196)
  const { useCapo } = useCapoSetting()
  const { easy, setEasy } = useEasySetting()

  // Status of one song: can play / can play with capo / not yet / no chords.
  function status(song) {
    const missing = missingChords(song, knownChords)
    if (missing === null) return 'none'
    if (missing.length === 0) return 'canPlay'
    return useCapo && bestCapo(song, knownChords)?.missing.length === 0 ? 'capo' : 'notYet'
  }

  // Numbers on top (tap one = filter the list)
  const count = { canPlay: 0, capo: 0, notYet: 0, none: 0 }
  for (const song of library) count[status(song)]++
  const can = count.canPlay + count.capo
  const withChords = can + count.notYet
  const tiles = [
    { id: 'all', n: library.length, label: 'songs', tone: 'total' },
    { id: 'canPlay', n: can, label: 'can play', tone: 'can' },
    { id: 'notYet', n: count.notYet, label: 'not yet', tone: 'cant' },
    // (#193) while the online search runs, these songs aren't "no chords" yet – they're still being searched
    { id: 'none', n: count.none, label: searching ? 'searching…' : 'no chords', tone: 'none' },
  ]

  const shown = library.filter((song) => {
    const m = marks[songKey(song)] || {}
    const s = status(song)
    if (filter === 'chords' && s === 'none') return false
    if (filter === 'canPlay' && s !== 'canPlay' && s !== 'capo') return false // capo songs count as playable (#33)
    if (filter === 'capo' && s !== 'capo') return false
    if (filter === 'notYet' && s !== 'notYet') return false
    if (filter === 'known' && !m.known) return false
    if (filter === 'learning' && stageOf(m) !== 'learning') return false
    if (filter === 'wish' && !m.wish) return false
    if (filter === 'none' && s !== 'none') return false
    const q = search.trim().toLowerCase()
    return !q || (song.title + ' ' + song.artist).toLowerCase().includes(q)
  })
  // Easiest first (#133): songs I can play, then 1 chord away, 2 away… (no chords = last). Same order otherwise = playlist order.
  const away = (song) => {
    const s = status(song)
    if (s === 'canPlay' || s === 'capo') return 0
    return s === 'none' ? 999 : missingChords(song, knownChords).length
  }
  shown.sort((a, b) => away(a) - away(b))

  return (
    <div className="page">
      <Hero tone="music" kicker="My Playlist" title={`${library.length.toLocaleString('en')} songs`} percent={withChords ? (can / withChords) * 100 : 0} sub={`You can play ${can} now`} art={<Record />}>
        <div className="hero-tiles">
          {tiles.map((t) => (
            <button key={t.id} className={`tile tile-${t.tone}` + (filter === t.id ? ' active' : '')} aria-pressed={filter === t.id} onClick={() => setFilter(t.id)}>
              <b>{t.n.toLocaleString('en')}</b> {t.label}
            </button>
          ))}
        </div>
      </Hero>

      {/* (#194) Nothing to play yet → say what to do: the chord that opens the most songs, or add easy sample songs */}
      {can === 0 && withChords > 0 && (() => {
        const pick = nextChordsToLearn(library, knownChords, marks)[0]
        // One chord opens songs → that chord. Otherwise → the song with the fewest new chords, and those chords.
        const first = library.map((song) => ({ song, need: missingChords(song, knownChords) })).filter((x) => x.need?.length)
          .sort((x, y) => x.need.length - y.need.length)[0]
        if (!pick && !first) return null
        const one = pick?.songs.length > 0
        const need = one ? [pick.chord] : first.need
        const list = need.length === 1 ? need[0] : need.slice(0, -1).join(', ') + ' and ' + need.at(-1)
        return (
          <section className="panel play-first">
            <h3>Learn {list} to play your {one && pick.songs.length > 1 ? 'first songs' : 'first song'}</h3>
            <p className="muted">{one ? unlockText(pick) : `${first.song.title} – ${first.song.artist}`}.{onAddSong && ' Or add songs from our library that you can play soon.'}</p>
            <div className="row">
              <button className="primary" onClick={() => goTo('byChord', need[0])}>{one ? `Learn ${need[0]}` : `Start with ${need[0]}`}</button>
              {onAddSong ? !more && <button className="link-btn" onClick={() => setMore(true)}>Songs you can play soon</button>
                : addSamples && <button className="link-btn" onClick={addSamples}>Add easy songs</button>}
            </div>
            {more && onAddSong && <LibrarySuggestions knownChords={knownChords} library={library} onAdd={onAddSong} />}
          </section>
        )
      })()}

      {/* (#196) More songs from the library – for everyone who can already play something */}
      {can > 0 && onAddSong && (
        <section className="panel more-songs">
          {more ? <><h3>Songs you can play</h3><LibrarySuggestions knownChords={knownChords} library={library} onAdd={onAddSong} /></>
            : <button className="link-btn" onClick={() => setMore(true)}>＋ Find more songs you can play</button>}
        </section>
      )}

      <div className="view-switch" role="group" aria-label="View">
        <button className={view === 'list' ? 'on' : ''} aria-pressed={view === 'list'} onClick={() => setView('list')}>List</button>
        <button className={view === 'map' ? 'on' : ''} aria-pressed={view === 'map'} onClick={() => setView('map')}>Map</button>
      </div>

      {view === 'map' ? <MusicMap library={library} knownChords={knownChords} onOpenSong={onOpenSong} onOpenChord={(c) => goTo('byChord', c)} /> : <>
      <div className="filters wrap">
        {FILTERS.filter((f) => f.id !== 'capo' || useCapo).map((f) => (
          <button
            key={f.id}
            className={filter === f.id ? 'filter active' : 'filter'}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <input
        className="search"
        placeholder="Search song or artist…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <label className="easy-toggle">
        <input type="checkbox" checked={easy} onChange={(e) => setEasy(e.target.checked)} />
        <span><b>Easy chords</b> <span className="muted small">– E7/G# → E, Fm6 → Fm</span></span>
      </label>
      <p className="muted small">{shown.length} shown · easiest first · {SWIPE_HELP}</p>

      <ul className="song-list">
        {shown.slice(0, 200).map((song) => (
          <SongRow
            key={songKey(song)}
            song={song}
            knownChords={knownChords}
            marks={marks}
            setMarks={setMarks}
            onOpenSong={onOpenSong}
          />
        ))}
      </ul>
      {shown.length > 200 && <p className="muted">Showing first 200 – use search to find more.</p>}
      </>}
    </div>
  )
}
