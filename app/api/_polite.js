// (#238) One polite queue per site. Before: every request slept before / after, one site after another – 88% of a
// song's search time was our own waiting. Now each site keeps its own pace (one request at a time, then a pause:
// Tab4u 1.5 s, the English sites 3 s – the same pace as before), and different sites work at the same time.
// Pages read in the last 10 minutes come from memory (the 2nd try asks for many of the same search pages).

const UA = 'GuitarPracticeTool/0.6 (personal learning project)'
const GAP = { 'www.tab4u.com': 1500, 'www.chordie.com': 3000, 'www.chords-and-tabs.net': 3000, 'www.azchords.com': 4000 }
const KEEP_MS = 10 * 60 * 1000
const MAX_PAGES = 400

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const queue = new Map() // site → the end of its last request + its pause
const pages = new Map() // url → { at, page: Promise<string> }

// (#245) A SLOW site (no answer in 20 s, or its own server fails: 500 / 502 / 504 / 520–524) is not a block: only that
// site is skipped for 10 minutes, the other sites go on. Before, one Tab4u timeout stopped the whole search for 15 min.
// A real block (403 / 429 / 503 / bot check) still stops everything (find-chords.js).
const SLOW_MS = 10 * 60 * 1000
const slowUntil = new Map() // site → time
const SLOW_STATUS = new Set([500, 502, 504, 520, 521, 522, 523, 524])
function slowError(site, why) {
  const e = new Error(`${site} slow (${why})`)
  e.slow = true
  return e
}
async function load(url, site) {
  if ((slowUntil.get(site) || 0) > Date.now()) throw slowError(site, 'paused') // it got slow while this one waited in line
  let res
  try {
    res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) })
  } catch (err) {
    slowUntil.set(site, Date.now() + SLOW_MS)
    throw slowError(site, err.name === 'TimeoutError' ? 'no answer in 20 s' : err.message)
  }
  if (!res.ok) {
    if (SLOW_STATUS.has(res.status)) { slowUntil.set(site, Date.now() + SLOW_MS); throw slowError(site, 'HTTP ' + res.status) }
    const e = new Error(`HTTP ${res.status}`)
    e.status = res.status
    e.retryAfter = Number(res.headers.get('retry-after')) || 0 // seconds the site asks us to wait (429 / 503)
    throw e
  }
  return res.text()
}

export function politeFetch(url) {
  const kept = pages.get(url)
  if (kept && Date.now() - kept.at < KEEP_MS) return kept.page
  const site = new URL(url).host
  if ((slowUntil.get(site) || 0) > Date.now()) return Promise.reject(slowError(site, 'paused'))
  const before = queue.get(site) || Promise.resolve()
  const page = before.then(() => load(url, site))
  queue.set(site, page.then(() => sleep(GAP[site] ?? 3000), () => sleep(GAP[site] ?? 3000)))
  pages.set(url, { at: Date.now(), page })
  page.catch(() => pages.delete(url)) // a failed page is asked again next time
  if (pages.size > MAX_PAGES) pages.delete(pages.keys().next().value)
  return page
}
