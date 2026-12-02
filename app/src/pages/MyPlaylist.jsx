import { stageOf } from '../logic/songbook.js'
import { useState } from 'react'
import { missingChords, songKey, nextChordsToLearn } from '../logic/songs.js'
import { bestCapo } from '../logic/capo.js'
import { useCapoSetting } from '../settings.js'
import Hero from '../components/Hero.jsx'
import { Record } from '../components/Art.jsx'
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

export default function MyPlaylist({ onShowSearch = null, onAddSong = null, addSamples = null, searching = false, startFilter = 'chords', goTo, library, knownChords, marks, setMarks, onOpenSong, goBack }) {
  const [filter, setFilter] = useState(startFilter)
  const [search, setSearch] = useState('')
  const [more, setMore] = useState(false) // library suggestions open (#196)
  const { useCapo } = useCapoSetting()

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
            <button key={t.id} className={`tile tile-${t.tone}` + (filter === t.id ? ' active' : '')} aria-pressed={filter === t.id} onClick={() => { setFilter(t.id); if (t.id === 'none' && searching) onShowSearch?.() }}>
              <b>{t.n.toLocaleString('en')}</b> {t.label}
            </button>
          ))}
        </div>
      </Hero>

      {/* (#204) Nothing to play yet → "the empty stage" (Sheer approved v2): learn the chord that opens the most songs, or add songs from our library */}
      {can === 0 && withChords > 0 && (() => {
        const pick = nextChordsToLearn(library, knownChords, marks)[0]
        // One chord opens songs → that chord. Otherwise → the song with the fewest new chords, and those chords.
        const first = library.map((song) => ({ song, need: missingChords(song, knownChords) })).filter((x) => x.need?.length)
          .sort((x, y) => x.need.length - y.need.length)[0]
        if (!pick && !first) return null
        const one = pick?.songs.length > 0
        const need = one ? [pick.chord] : first.need
        const list = need.length === 1 ? need[0] : need.slice(0, -1).join(', ') + ' and ' + need.at(-1)
        const n = one ? pick.songs.length : 0
        // Fewer than 3 chords → songs with only easy chords. (#217) Library songs have at least 3 chords, so with
        // 2 chords (e.g. Am + Em) "play now" was always empty → show songs 1–2 easy chords away instead.
        const easy = knownChords.length < 3
        return (
          <section className="stage-card">
            {!more && <StageArt />}
            <h3>The stage is ready!</h3>
            {!more && <p className="stage-sub">But you can't play any song from your playlist yet.{(onAddSong || addSamples) && ' You have 2 options:'}</p>}
            <button className="way way-learn" onClick={() => goTo('byChord', need[0])}>
              <span className="way-n">1</span>
              <span className="way-col"><b>Learn {list}</b><span>{one ? `Unlocks ${n} ${n === 1 ? 'song' : 'songs'} from your playlist` : `Unlocks your first song: ${first.song.title} – ${first.song.artist}`}</span></span>
              <span className="way-go" aria-hidden="true">›</span>
            </button>
            {onAddSong ? (
              <button className={more ? 'way way-add open' : 'way way-add'} aria-expanded={more} onClick={() => setMore(!more)}>
                <span className="way-n">2</span>
                <span className="way-col"><b>{easy ? 'Add easy songs' : 'Add songs you can play now'}</b>{!more && <span>{easy ? 'Only easy chords, like G, C and Em' : 'With the chords you know'}</span>}</span>
                <span className="way-go" aria-hidden="true">{more ? '⌄' : '›'}</span>
              </button>
            ) : addSamples && (
              <button className="way way-add" onClick={addSamples}>
                <span className="way-n">2</span>
                <span className="way-col"><b>Add easy songs</b><span>Sample songs with easy chords</span></span>
                <span className="way-go" aria-hidden="true">›</span>
              </button>
            )}
            {more && onAddSong && <LibrarySuggestions knownChords={knownChords} library={library} onAdd={onAddSong} mode={easy ? 'easy' : 'now'} first={10} />}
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

      {/* (#201) the Map view is hidden for now (Sheer) – components/MusicMap.jsx stays for later */}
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

      {/* (#199) the "Easy chords" switch left this page (Sheer) – it stays in Profile */}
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
    </div>
  )
}

// (#204) A stage with a spotlight on an empty mic
function StageArt() {
  return (
    <svg className="stage-art" viewBox="0 0 260 86" width="100%" height="86" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <path className="stage-beam" d="M118 0h24l40 80H78z" fill="#ffe9a6" opacity=".22" />
      <ellipse cx="130" cy="80" rx="56" ry="6" fill="#ffe9a6" opacity=".45" />
      <rect x="128" y="30" width="4" height="48" fill="#cfc7e8" />
      <rect x="118" y="76" width="24" height="4" rx="2" fill="#cfc7e8" />
      <rect x="124" y="18" width="12" height="16" rx="6" fill="#ece7fb" />
      <text x="44" y="54" fontSize="18" fill="#ffc23d">♪</text>
      <text x="206" y="40" fontSize="15" fill="#f06a9a">♫</text>
    </svg>
  )
}
