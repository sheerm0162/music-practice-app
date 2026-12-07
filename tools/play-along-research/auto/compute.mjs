// Automatic play along for every song with a chord page + synced lyric times (v13, one loop). Saves ONLY chord names,
// beats, speed and start time – no lyrics. A song is "confident" when one chord loop covers most of its page,
// most sung lines were matched to the page, and the speed fits the lyric times well.
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { createHash } from 'node:crypto'
const P = '../playtest/'
const { pageUnits, lrcLines, pageCapo } = await import(P + 'lib.mjs')
globalThis.TEMPO2 = true
const { v15 } = await import(P + 'v14.mjs')
const { sungLines } = await import(P + 'sung.mjs')
const { pageUnitsCT } = await import(P + 'ct.mjs')
const lib = JSON.parse(readFileSync('/Users/sheermanor/Desktop/Sheer P/Music Practice App/data/shared-chords.json')).songs.filter((x) => (x.site === 'Tab4u' || x.site === 'Chords-and-tabs') && x.url)
const id = (s) => createHash('md5').update(s.title + '|' + s.artist).digest('hex').slice(0, 16)
const out = [], why = {}
let n = 0
for (const s of lib) {
  const k = id(s), fl = 'cache/lrc/' + k + '.json', fp = 'cache/page/' + k + '.html', fd = 'cache/dz/' + k + '.json'
  if (!existsSync(fl) || !existsSync(fp)) continue
  const L = JSON.parse(readFileSync(fl)); if (!L.lrc) continue
  const D = existsSync(fd) ? JSON.parse(readFileSync(fd)) : {}
  n++
  // a live version or a medley has other timing: skip unless the library title says so too
  const nm = (L.name || '').split(' – ')[0]
  if (/\blive\b|medley|מחרוזת|הופעה| & /i.test(nm) && !/\blive\b|medley|מחרוזת|הופעה| & /i.test(s.title)) { why['no: live / medley timing'] = (why['no: live / medley timing'] || 0) + 1; continue }
  const fail = (r) => { why[r] = (why[r] || 0) + 1 }
  const fr = 'cache/res/' + k + '.json', VER = 'v15b' + (existsSync(fd) ? 'd' : '')
  if (existsSync(fr)) { const c = JSON.parse(readFileSync(fr)); if (c.ver === VER) { if (c.row) out.push(c.row); fail(c.why); continue } }
  const save = (row, w) => writeFileSync(fr, JSON.stringify({ ver: VER, row, why: w }))
  try {
    const html = readFileSync(fp, 'utf8'), units = s.site === 'Tab4u' ? pageUnits(html) : pageUnitsCT(html), lrc = lrcLines(L.lrc)
    if (units.filter((u) => u.kind === 'line').length < 4) { fail('page has few chord lines'); save(null, 'page has few chord lines'); continue }
    const dur = D.duration || L.duration
    // Deezer's speed only when its song length matches the lyric site's (same recording)
    const hint = D.bpm && (!L.duration || Math.abs(D.duration - L.duration) < 6) ? D.bpm : 0
    const sg = sungLines(units, lrc, hint, dur, 'even', null)
    const own = sg.sung.filter((x) => x.own).length / Math.max(1, sg.sung.length)
    if (!(own >= 0.6 && sg.f.fit <= 0.2 && sg.f.bpm >= 55 && sg.f.bpm <= 170)) { const w0 = own < 0.6 ? 'no: lyrics differ from the page' : sg.f.fit > 0.2 ? 'no: speed unclear' : 'no: speed out of range'; fail(w0); save(null, w0); continue }
    const r = v15(units, lrc, hint, dur)
    const one = r.how === 'one loop', cov = r.covered || 0
    const base = own >= 0.6 && sg.f.fit <= 0.2 && r.bpm >= 55 && r.bpm <= 170
    const loopN = one ? (r.loops.Verse || '').split(' ').length : 0
    const ok = base && one && loopN >= 2 && loopN <= 4
    const tier = ok ? 'good' : base ? 'maybe (several parts)' : 'no'
    const w = (ok ? 'good (one loop)' : base && one ? 'maybe: long loop (' + loopN + ' chords)' : !base ? (own < 0.6 ? 'no: lyrics differ from the page' : sg.f.fit > 0.2 ? 'no: speed unclear' : 'no: speed out of range') : 'maybe: several parts'); fail(w)
    out.push({ title: s.title, artist: s.artist, site: s.site, url: s.url, ok, tier, how: r.how, bpm: +r.bpm.toFixed(2), offset: +r.offset.toFixed(2), capo: pageCapo(html), loops: r.loops, coverage: +cov.toFixed(2), matched: +own.toFixed(2), fit: +sg.f.fit.toFixed(3), speedFrom: hint ? 'deezer+lyrics' : 'lyrics', tl: r.tl.map(([c, b]) => [c, b]) }); save(out[out.length - 1], w)
  } catch (e) { fail('error: ' + e.message.slice(0, 40)); save(null, 'error: ' + e.message.slice(0, 40)) }
}
const good = out.filter((x) => x.ok)
writeFileSync('play-along-auto.json', JSON.stringify({ made: new Date().toISOString(), method: 'v15: one steady loop, or parts found by the code (chord page + synced lyric times)', songs: out }))
console.log('songs with page + synced lyrics', n, '| confident', good.length, '| not confident', out.length - good.length)
console.log(why)
console.log(good.slice(0, 12).map((x) => x.title + ' – ' + x.artist + ' | ' + JSON.stringify(x.loops) + ' | ' + x.bpm).join('\n'))
