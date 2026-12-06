// (#238) One song, two tries – used by api/find-chords.js (and the test on the Mac).
// 1st try: Tab4u (+ other names) → the artist's Tab4u page (Hebrew songs in English letters) → Chordie + Chords-and-tabs.
// 2nd try, right away, only if the 1st missed: rap too, the shorter title, every artist ('Eminem;Skylar Grey').
// The app shows "searching" until both tries are done (the song is "done" only after this returns).
// A miss gets a reason, so we can fix by numbers: partial page / page refused / other artist / not on the sites.
import { findSong } from './_tab4u.js'
import { findMore } from './_more.js'
import { findByArtistPage } from './_artistpage.js'
import { pausesOn, pauseSite, isBlock } from './_polite.js'
import { coverByLyrics } from './_covers.js'

export const SEARCH_VERSION = 4 // (#281: covers by lyrics, artists' other names, capo in words) · (#244/#245: 'ft.' titles, P!nk, 969 artist names) · up it when the search gets better → old misses are searched again by the timer

const HEB = /[֐-׿]/
function reasonOf(t) {
  if (t.partial) return 'partial page' // the song was there, but only a part of it (the intro, a few chords)
  if (t.refused) return 'page refused' // the site answered 403 for that one song page
  if (t.near) return 'other artist' // a song with this name is there, but by another artist (a cover / a name we don't match)
  return 'not on the sites'
}

// (#245) A slow site (timeout / its server fails) is skipped for this song instead of stopping the whole search
async function unlessSlow(site, run, trace) {
  try {
    return await run()
  } catch (e) {
    // (#257) a blocked / paused site is skipped for this song, like a slow one – but remembered (trace.paused)
    if (pausesOn() && (e.paused || isBlock(e))) {
      if (!e.paused) pauseSite(site, e)
      ;(trace.paused ||= new Set()).add(site)
      return null
    }
    if (!e.slow) throw e
    ;(trace.skipped ||= new Set()).add(site)
    return null
  }
}

// → { hit, tries, reason, block, later, paused } · throws on a real block before anything was found (403/429/503/bot check).
// later = not found, but a site was skipped (slow) → don't call it a miss, search it again later.
export async function searchSong(song) {
  const trace = {}
  const { title, artist } = song
  const album = song.album || ''
  let hit = (await unlessSlow('Tab4u', () => findSong(title, artist, trace), trace)) ||
    (await unlessSlow('Tab4u', () => findByArtistPage(title, artist, trace), trace)) ||
    (await findMore(title, artist, album, { trace }))
  // (#281) same name on Tab4u by another singer → a cover? Only if the lyrics match (_covers.js)
  if (!hit && trace.nearList?.length) hit = await unlessSlow('Tab4u', () => coverByLyrics(title, artist, trace.nearList, trace), trace)
  let tries = 1
  if (!hit && !HEB.test(title + artist)) {
    tries = 2
    hit = await findMore(title, artist, album, { deep: true, trace })
  }
  const later = !hit && trace.skipped?.size ? [...trace.skipped] : null
  // (#257) not found while a site was paused → not a final miss: it's searched again after the pause (find-chords.js)
  const paused = !hit && trace.paused?.size ? [...trace.paused] : null
  return { hit, tries, reason: hit ? null : paused ? 'site paused' : reasonOf(trace), block: trace.block || null, later, paused }
}
