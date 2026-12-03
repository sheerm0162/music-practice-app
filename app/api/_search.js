// (#238) One song, two tries – used by api/find-chords.js (and the test on the Mac).
// 1st try: Tab4u (+ other names) → the artist's Tab4u page (Hebrew songs in English letters) → Chordie + Chords-and-tabs.
// 2nd try, right away, only if the 1st missed: rap too, the shorter title, every artist ('Eminem;Skylar Grey').
// The app shows "searching" until both tries are done (the song is "done" only after this returns).
// A miss gets a reason, so we can fix by numbers: partial page / page refused / other artist / not on the sites.
import { findSong } from './_tab4u.js'
import { findMore } from './_more.js'
import { findByArtistPage } from './_artistpage.js'

export const SEARCH_VERSION = 2 // up it when the search gets better → old misses are searched again by the timer

const HEB = /[֐-׿]/
function reasonOf(t) {
  if (t.partial) return 'partial page' // the song was there, but only a part of it (the intro, a few chords)
  if (t.refused) return 'page refused' // the site answered 403 for that one song page
  if (t.near) return 'other artist' // a song with this name is there, but by another artist (a cover / a name we don't match)
  return 'not on the sites'
}

// → { hit, tries, reason, block } · throws on a real block before anything was found (403/429/5xx on a search page)
export async function searchSong(song) {
  const trace = {}
  const { title, artist } = song
  const album = song.album || ''
  let hit = (await findSong(title, artist, trace)) || (await findByArtistPage(title, artist, trace)) ||
    (await findMore(title, artist, album, { trace }))
  let tries = 1
  if (!hit && !HEB.test(title + artist)) {
    tries = 2
    hit = await findMore(title, artist, album, { deep: true, trace })
  }
  return { hit, tries, reason: hit ? null : reasonOf(trace), block: trace.block || null }
}
