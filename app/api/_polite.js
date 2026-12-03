// (#238) One polite queue per site. Before: every request slept before / after, one site after another – 88% of a
// song's search time was our own waiting. Now each site keeps its own pace (one request at a time, then a pause:
// Tab4u 1.5 s, the English sites 3 s – the same pace as before), and different sites work at the same time.
// Pages read in the last 10 minutes come from memory (the 2nd try asks for many of the same search pages).

const UA = 'GuitarPracticeTool/0.6 (personal learning project)'
const GAP = { 'www.tab4u.com': 1500, 'www.chordie.com': 3000, 'www.chords-and-tabs.net': 3000 }
const KEEP_MS = 10 * 60 * 1000
const MAX_PAGES = 400

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const queue = new Map() // site → the end of its last request + its pause
const pages = new Map() // url → { at, page: Promise<string> }

async function load(url) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) })
  if (!res.ok) {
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
  const before = queue.get(site) || Promise.resolve()
  const page = before.then(() => load(url))
  queue.set(site, page.then(() => sleep(GAP[site] ?? 3000), () => sleep(GAP[site] ?? 3000)))
  pages.set(url, { at: Date.now(), page })
  page.catch(() => pages.delete(url)) // a failed page is asked again next time
  if (pages.size > MAX_PAGES) pages.delete(pages.keys().next().value)
  return page
}
