import { stageOf } from '../logic/songbook.js'
import { useState } from 'react'
import { missingChords, songKey, nextChordsToLearn } from '../logic/songs.js'
import { bestCapo } from '../logic/capo.js'
import { useCapoSetting } from '../settings.js'
import Hero from '../components/Hero.jsx'
import { Record, StageArt } from '../components/Art.jsx'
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
      {/* (#255) Also when NO song has chords yet (a niche playlist, or the search still runs): before, this card and the
          suggestions were both hidden then – an almost empty app. Now the card shows with one way: add easy songs (Sheer). */}
      {can === 0 && (withChords > 0 || onAddSong) && (() => {
        const pick = nextChordsToLearn(library, knownChords, marks)[0]
        // One chord opens songs → that chord. Otherwise → the song with the fewest new chords, and those chords.
        const first = library.map((song) => ({ song, need: missingChords(song, knownChords) })).filter((x) => x.need?.length)
          .sort((x, y) => x.need.length - y.need.length)[0]
        const canLearn = !!(pick || first) // a chord to learn exists only when some song has chords
        if (!canLearn && !onAddSong) return null
        const one = pick?.songs.length > 0
        const need = !canLearn ? [] : one ? [pick.chord] : first.need
        const list = need.length === 1 ? need[0] : need.slice(0, -1).join(', ') + ' and ' + need.at(-1)
        const n = one ? pick.songs.length : 0
        // Fewer than 3 chords → songs with only easy chords, fewest new chords first (#219). (#226) The library now also
        // suggests 2-chord songs, so with Am + Em the few songs you can play right away come first, then 'Learn Dm / G' songs.
        const easy = knownChords.length < 3
        return (
          <section className="stage-card">
            {!more && <StageArt />}
            <h3>The stage is ready!</h3>
            {!more && canLearn && <p className="stage-sub">But you can't play any song from your playlist yet.{(onAddSong || addSamples) && ' You have 2 options:'}</p>}
            {!more && !canLearn && <p className="stage-sub">{searching ? "We're still looking for your songs' chords." : "Your songs don't have chords yet."} Meanwhile, add easy songs and start playing:</p>}
            {canLearn && (
              <button className="way way-learn" onClick={() => goTo('byChord', need[0])}>
                <span className="way-n">1</span>
                <span className="way-col"><b>Learn {list}</b><span>{one ? `Unlocks ${n} ${n === 1 ? 'song' : 'songs'} from your playlist` : `Unlocks your first song: ${first.song.title} – ${first.song.artist}`}</span></span>
                <span className="way-go" aria-hidden="true">›</span>
              </button>
            )}
            {onAddSong ? (
              <button className={more ? 'way way-add open' : 'way way-add'} aria-expanded={more} onClick={() => setMore(!more)}>
                <span className="way-n">{canLearn ? 2 : '+'}</span>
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
      {/* (#265) Only a few playable songs (1–9) → a clear, fun card (Sheer picked option A): add songs from our library
          that use only your chords, and the chord that opens the most of your songs. From 10 songs on: the quiet link below. */}
      {can > 0 && can < 10 && onAddSong && (() => {
        const pick = nextChordsToLearn(library, knownChords, marks)[0]
        const k = knownChords.length
        return (
          <section className="few-card">
            <h3>Your playlist is a bit too cool for {k} {k === 1 ? 'chord' : 'chords'} 😎</h3>
            <button className="few-add" aria-expanded={more} onClick={() => setMore(!more)}>＋ Add more songs I can play now</button>
            {more && <LibrarySuggestions knownChords={knownChords} library={library} onAdd={onAddSong} mode="now" first={10} />}
            {pick?.songs.length > 0 && (
              <button className="few-next" onClick={() => goTo('byChord', pick.chord)}>🎸 Learn <b>{pick.chord}</b> → {pick.songs.length} more {pick.songs.length === 1 ? 'song' : 'songs'} from your playlist</button>
            )}
          </section>
        )
      })()}

      {can >= 10 && onAddSong && (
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
