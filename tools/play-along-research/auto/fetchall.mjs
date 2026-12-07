// Night run: for every Tab4u song of the library → synced lyric times (LRCLIB), speed + length (Deezer), the chord page (Tab4u).
// Cached per song in cache/ (temporary, scratchpad only). Polite: LRCLIB 3 at a time, Deezer 4/s, Tab4u one page every 2 s.
import { readFileSync, writeFileSync, existsSync, appendFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const UA = { 'User-Agent': 'PlayYourList/1.0 (guitar practice app)' }
const lib = JSON.parse(readFileSync('/Users/sheermanor/Desktop/Sheer P/Music Practice App/data/shared-chords.json')).songs.filter((x) => x.site === (process.env.SITE || 'Tab4u') && x.url)
const PRIO = process.env.SITE ? 'prio-all.json' : 'prio.json', GAP = process.env.SITE ? 3000 : 2000
const id = (s) => createHash('md5').update(s.title + '|' + s.artist).digest('hex').slice(0, 16)
const log = (m) => appendFileSync(process.env.SITE ? 'run-ct.log' : 'run.log', new Date().toISOString().slice(11, 19) + ' ' + m + '\n')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const clean = (t) => t.replace(/\s*[\(\[].*?[\)\]]\s*/g, ' ').replace(/\s+-\s+.*$/, '').trim()
async function getJson(url, tries = 3) {
  for (let k = 0; k < tries; k++) {
    try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) }); if (r.status === 404) return null; if (r.status === 429) { await sleep(10000); continue } if (!r.ok) { await sleep(2000); continue } return await r.json() } catch { await sleep(3000) }
  }
  return undefined
}
// A) LRCLIB
const stage = process.argv[2] || 'all'
if (stage === 'all' || stage === 'lrc') {
  let n = 0, hit = 0
  const pr0 = existsSync(PRIO) ? new Map(JSON.parse(readFileSync(PRIO)).map((k, i) => [k, i])) : new Map()
  const todo = lib.filter((s) => !existsSync('cache/lrc/' + id(s) + '.json')).sort((a, b) => (pr0.get(id(a)) ?? 1e9) - (pr0.get(id(b)) ?? 1e9))
  log('LRC start ' + todo.length)
  await Promise.all([0, 1, 2, 3].map(async (w) => {
    for (let i = w; i < todo.length; i += 4) {
      const s = todo[i]; let best = null
      for (const t of [...new Set([s.title, clean(s.title)])]) {
        const j = await getJson(`https://lrclib.net/api/search?track_name=${encodeURIComponent(t)}&artist_name=${encodeURIComponent(s.artist)}`)
        if (j === undefined) { best = 'ERR'; break }
        best = (j || []).find((y) => y.syncedLyrics && !y.instrumental) || null
        if (best) break
      }
      if (best === 'ERR') continue
      writeFileSync('cache/lrc/' + id(s) + '.json', JSON.stringify(best ? { lrc: best.syncedLyrics, duration: best.duration, name: best.trackName + ' – ' + best.artistName } : {}))
      n++; if (best) hit++
      if (n % 500 === 0) log(`LRC ${n}/${todo.length} synced ${hit}`)
      await sleep(80)
    }
  }))
  log(`LRC done ${n} synced ${hit}`)
}
const withLrc = () => lib.filter((s) => { const f = 'cache/lrc/' + id(s) + '.json'; return existsSync(f) && JSON.parse(readFileSync(f)).lrc })
// B) Deezer
if (stage === 'all' || stage === 'dz') {
  const todo = withLrc().filter((s) => !existsSync('cache/dz/' + id(s) + '.json'))
  log('DZ start ' + todo.length); let n = 0
  for (const s of todo) {
    const q = encodeURIComponent(`artist:"${s.artist}" track:"${clean(s.title)}"`)
    const r = await getJson('https://api.deezer.com/search?q=' + q)
    const tid = r?.data?.[0]?.id
    const t = tid ? await getJson('https://api.deezer.com/track/' + tid) : null
    writeFileSync('cache/dz/' + id(s) + '.json', JSON.stringify(t ? { bpm: t.bpm || 0, duration: t.duration, name: t.title + ' – ' + t.artist?.name } : {}))
    if (++n % 300 === 0) log(`DZ ${n}/${todo.length}`)
    await sleep(450)
  }
  log('DZ done ' + n)
}
// C) Tab4u pages
if (stage === 'all' || stage === 'page') {
  const pr = existsSync(PRIO) ? new Map(JSON.parse(readFileSync(PRIO)).map((k, i) => [k, i])) : new Map()
  const todo = withLrc().filter((s) => !existsSync('cache/page/' + id(s) + '.html')).sort((a, b) => (pr.get(id(a)) ?? 1e9) - (pr.get(id(b)) ?? 1e9))
  log('PAGE start ' + todo.length); let n = 0, bad = 0
  for (const s of todo) {
    try {
      const r = await fetch(s.url, { headers: { 'User-Agent': 'GuitarPracticeTool/0.6 (personal learning project)' }, signal: AbortSignal.timeout(20000) })
      if ([403, 429, 503].includes(r.status)) { log('PAGE blocked ' + r.status + ' – waiting 15 min'); await sleep(15 * 60000); if (++bad > 3) { log('PAGE stop: blocked'); break } continue }
      if (r.ok) writeFileSync('cache/page/' + id(s) + '.html', await r.text())
    } catch (e) { log('PAGE err ' + e.message); await sleep(10000) }
    if (++n % 200 === 0) log(`PAGE ${n}/${todo.length}`)
    await sleep(GAP)
  }
  log('PAGE done ' + n)
}
