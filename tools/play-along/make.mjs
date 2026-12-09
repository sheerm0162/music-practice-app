// Play along for a new song, in one command. Full guide: docs/play-along-how-to.md
//   node tools/play-along/make.mjs "Song title" "Artist" [--url <chord page>] [--no-audio]
// Steps: chord page + synced lyric TIMES + 30 s preview → automatic draft → measured on the record (speed, key, strum
// per part, loudness per part) → hand fixes from songs/<id>.fix.json → out/<id>.json + out/<id>.report.txt + out/index.html
// Saves chords and numbers only. Lyrics, the chord page and the audio stay in cache/ (not in git); the audio is deleted.
import { readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..', '..')
const { pageUnits, lrcLines, pageCapo, pageShapesOf } = await import('./draft/lib.mjs')
const { pageUnitsCT } = await import('./draft/ct.mjs')
globalThis.TEMPO2 = true
const { v15 } = await import('./draft/v14.mjs')
const { sungLines } = await import('./draft/sung.mjs')
const { chordShapes } = await import('./draft/diagrams-node.mjs')

const args = process.argv.slice(2), flag = (n) => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1] }
const urlArg = flag('--url'), noAudio = args.includes('--no-audio') && args.splice(args.indexOf('--no-audio'), 1)
const [title, artist] = args
if (!title || !artist) { console.log('usage: node make.mjs "Song title" "Artist" [--url <chord page>] [--no-audio]'); process.exit(1) }
const id = createHash('md5').update(title + '|' + artist).digest('hex').slice(0, 16)
for (const d of ['cache', 'out', 'songs']) mkdirSync(join(HERE, d), { recursive: true })
const C = (n) => join(HERE, 'cache', id + '.' + n), UA = { 'User-Agent': 'PlayYourList-tools/1.0' }
const getJson = async (u) => { const r = await fetch(u, { headers: UA }); return r.ok ? r.json() : null }
const flags = [], note = (t) => { flags.push(t); console.log('  ⚠︎', t) }

// ---------- 1. the chord page
let url = urlArg
if (!url && existsSync(join(ROOT, 'data', 'shared-chords.json'))) {
  const n = (t) => String(t).toLowerCase().trim()
  const hit = JSON.parse(readFileSync(join(ROOT, 'data', 'shared-chords.json'))).songs.find((s) => n(s.title) === n(title) && n(s.artist) === n(artist) && s.url && /Tab4u|Chords-and-tabs/.test(s.site))
  url = hit?.url
}
if (!url) { console.log('No chord page found in the library. Give one: --url <Tab4u or Chords-and-tabs page>'); process.exit(1) }
if (!existsSync(C('page.html'))) {
  let html
  if (/tab4u/.test(url)) { const T = await import(join(ROOT, 'app', 'api', '_tab4u.js')); const p = await T.fetchPage(url); html = typeof p === 'string' ? p : await p.text() } else html = await (await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } })).text()
  writeFileSync(C('page.html'), html)
}
const html = readFileSync(C('page.html'), 'utf8'), units = /tab4u/.test(url) ? pageUnits(html) : pageUnitsCT(html)
if (units.filter((u) => u.kind === 'line').length < 4) { console.log('The chord page has too few chord lines.'); process.exit(1) }

// ---------- 2. synced lyric times (LRCLIB) – used for timing only, never saved in the result
if (!existsSync(C('lrc.json'))) {
  const q = `artist_name=${encodeURIComponent(artist)}&track_name=${encodeURIComponent(title)}`
  let j = await getJson('https://lrclib.net/api/get?' + q)
  if (!j?.syncedLyrics) j = ((await getJson('https://lrclib.net/api/search?' + q)) || []).find((x) => x.syncedLyrics)
  writeFileSync(C('lrc.json'), JSON.stringify({ lrc: j?.syncedLyrics || null, duration: j?.duration || 0, name: j ? j.trackName + ' – ' + j.artistName : null }))
}
const LR = JSON.parse(readFileSync(C('lrc.json')))
if (!LR.lrc) { console.log('No synced lyric times for this song (LRCLIB). It cannot be timed to the record – keep the simple play along.'); process.exit(1) }
const lrc = lrcLines(LR.lrc)

// ---------- 3. the record: Deezer speed + 30 s preview (same recording = same length as the lyric file)
if (!existsSync(C('dz.json'))) {
  const same = (r) => (r?.data || []).filter((x) => x.preview && (!LR.duration || Math.abs(x.duration - LR.duration) < 6))
  let hit = same(await getJson('https://api.deezer.com/search?q=' + encodeURIComponent(`artist:"${artist}" track:"${title}"`)))
  if (!hit.length) hit = same(await getJson('https://api.deezer.com/search?q=' + encodeURIComponent(artist + ' ' + title)))
  const t = hit[0] ? await getJson('https://api.deezer.com/track/' + hit[0].id) : null
  writeFileSync(C('dz.json'), JSON.stringify({ bpm: t?.bpm || 0, duration: t?.duration || 0, preview: t?.preview || null, name: t ? t.title + ' – ' + t.artist?.name : null }))
}
const DZ = JSON.parse(readFileSync(C('dz.json'))), dur = DZ.duration || LR.duration

// ---------- 4. the automatic draft (chord page order + lyric times → loop / parts on a steady bar grid)
let sg = sungLines(units, lrc, DZ.bpm || 0, dur, 'even', null)
const own = sg.sung.filter((x) => x.own).length / Math.max(1, sg.sung.length)
if (own < 0.6) note(`only ${Math.round(own * 100)}% of the sung lines were found on the chord page (other version of the song?)`)
if (sg.f.fit > 0.2) note('the speed does not fit the lyric times well (fit ' + sg.f.fit.toFixed(2) + ')')
let r = v15(units, lrc, DZ.bpm || 0, dur)
let bpm = r.bpm, t0 = r.offset
// part names: the chord page's part of the last sung line that started; Intro before the singing
const partName = (s) => (s || 'Verse').replace(/[:\[\]]/g, '').replace(/\s*\d+$/, '').trim() || 'Verse'
const named = (r, sg) => { const starts = sg.sung.map((s) => [s.start, partName(s.sec)]); let beat = 0; return r.tl.map(([c, b]) => { let p = 'Intro'; for (const [st, nm] of starts) { if (st <= beat + 0.01) p = nm; else break } beat += b; return [c, b, p] }) }
let tl = named(r, sg)
let oneLoop = r.how === 'one loop'
const loops = r.loops
console.log(`${title} – ${artist}\n  draft: ${r.how}, ${bpm.toFixed(2)} bpm, loops ${JSON.stringify(loops)}`)

// ---------- 5. hand fixes (songs/<id>.fix.json) – see the guide. "parts" replaces the whole chord timeline.
const fixFile = join(HERE, 'songs', id + '.fix.json'), FIX = existsSync(fixFile) ? JSON.parse(readFileSync(fixFile)) : {}
const loopOf = (txt) => txt.trim().split(/\s+/).map((x) => { const m = /^(.*?)(\d+(?:\.\d+)?)$/.exec(x); if (!m) throw new Error('fix file: write each chord with its beats, like "G3 Em1": ' + x); return [m[1], +m[2]] })
if (FIX.parts) tl = FIX.parts.flatMap(([name, loop, times = 1]) => Array.from({ length: times }, () => loopOf(loop).map(([c, b]) => [c, b, name])).flat())
if (FIX.tl) tl = FIX.tl
if (FIX.bpm) bpm = FIX.bpm
if (FIX.t0 != null) t0 = FIX.t0

// ---------- 6. measure on the record
let M = null
const measure = () => {
  if (noAudio || !DZ.preview) return null
  writeFileSync(C('draft.json'), JSON.stringify({ bpm, tl }))
  const out = JSON.parse(execFileSync('python3', [join(HERE, 'measure.py'), C('clip.wav'), C('draft.json')], { maxBuffer: 1 << 26 }).toString())
  return out.error ? null : out
}
if (!noAudio && DZ.preview) {
  writeFileSync(C('clip.mp3'), Buffer.from(await (await fetch(DZ.preview)).arrayBuffer()))
  execFileSync('afconvert', ['-f', 'WAVE', '-d', 'LEI16@22050', '-c', '1', C('clip.mp3'), C('clip.wav')])
  M = measure()
  // another speed fits the record's bars much better (often ×7/8 or ×8/7 when lyric lines start off the bar): draft again at that speed
  if (M && !FIX.bpm && !FIX.parts && !FIX.tl) {
    const sc = M.speed_candidates, best = Object.entries(sc).filter(([k]) => ['7/8', '8/7'].includes(k)).sort((a, b) => b[1][1] - a[1][1])[0]
    if (best && best[1][1] - sc.draft[1] >= 0.05) {
      const keep = { r, sg, tl, bpm, t0, M, oneLoop }, f = { bpm: best[1][0] }
      try {
        const lt = lrc.filter((l) => l.text).map((l) => l.t), spb = 60 / f.bpm; let bo = 0, be = Infinity
        for (let o = 0; o < 4 * spb; o += 0.01) { const e = lt.reduce((a, t) => { const x = ((t - o) / (4 * spb)) % 1; return a + Math.min(x, 1 - x) }, 0); if (e < be) { be = e; bo = o } }
        f.offset = bo; f.fit = be / lt.length
        sg = sungLines(units, lrc, f.bpm, dur, 'even', f); r = v15(units, lrc, f.bpm, dur, { force: f }); bpm = r.bpm; t0 = r.offset; tl = named(r, sg); oneLoop = r.how === 'one loop'
        const M2 = measure()
        if (M2 && M2.score > keep.M.score + 0.03) { M = M2; console.log(`  speed changed to ${bpm.toFixed(2)} (×${best[0]}): score ${keep.M.score} → ${M2.score}`); flags.push(`speed changed from ${keep.bpm.toFixed(2)} to ${bpm.toFixed(2)} because the record's bars repeat at that speed – check by ear`) } else ({ r, sg, tl, bpm, t0, M, oneLoop } = keep)
      } catch (e) { ({ r, sg, tl, bpm, t0, M, oneLoop } = keep) }
    }
  }
  if (M && !FIX.bpm && M.bpm_used !== bpm) {
    // the record's own speed; the start is refitted so the sung lines stay where the lyric times put them
    const old = bpm; bpm = M.bpm_used
    if (FIX.t0 == null) { const d = sg.sung.map((s, i) => sg.real[i].t - s.start * 60 / bpm).sort((a, b) => a - b); t0 = d[Math.floor(d.length / 2)] }
    console.log(`  speed from the record: ${bpm} (draft ${old.toFixed(2)})`)
    M = measure()
  }
} else note('no 30 s preview of the same recording – nothing was checked on the record')

// ---------- 7. strum + loudness per part, from the hits on the record
const toStrum = (h) => {
  const ev = [0, 2, 4, 6, 8, 10, 12, 14].map((i) => h[i]), od = [1, 3, 5, 7, 9, 11, 13, 15].map((i) => h[i]), avg = (a) => a.reduce((x, y) => x + y, 0) / a.length
  const s = Array(16).fill('-')
  if (avg(od) / Math.max(avg(ev), 0.01) >= 0.6) { // 16th-note feel: downs on the 8ths, ups between
    for (let i = 0; i < 16; i++) s[i] = h[i] >= 0.6 ? (i % 2 ? 'U' : 'D') : h[i] >= 0.4 ? (i % 2 ? 'u' : 'd') : '-'
  } else { // 8th-note feel
    const ands = [2, 6, 10, 14], allDown = bpm >= 110 && ands.every((i) => h[i] >= 0.6)
    for (const i of [0, 4, 8, 12]) s[i] = h[i] >= 0.5 ? 'D' : h[i] >= 0.3 ? 'd' : '-'
    for (const i of ands) s[i] = h[i] >= 0.6 ? (allDown ? 'D' : 'U') : h[i] >= 0.4 ? (allDown ? 'd' : 'u') : '-'
  }
  s[0] = 'D'
  return s.join('')
}
const partNames = [...new Set(tl.map((x) => x[2]))], strums = {}, patBy = {}, volBy = {}, measured = []
const kindOf = (n) => (/chorus|פזמון/i.test(n) ? 'chorus' : /intro|פתיחה|outro|סיום/i.test(n) ? 'edge' : /bridge|מעבר|c part/i.test(n) ? 'bridge' : 'verse')
if (M) {
  const maxLoud = Math.max(...Object.values(M.parts).map((p) => p.loud))
  for (const [n, p] of Object.entries(M.parts)) if (p.bars >= 2) { strums['auto_' + n] = toStrum(p.hits16); patBy[n] = 'auto_' + n; volBy[n] = +Math.min(1, Math.max(0.6, p.loud / maxLoud)).toFixed(2); measured.push(n) }
}
for (const n of partNames) if (!patBy[n]) {
  const like = measured.find((m) => kindOf(m) === kindOf(n))
  if (like) { patBy[n] = patBy[like]; volBy[n] = volBy[like] } else volBy[n] = { chorus: 1, edge: 0.75, bridge: 0.9, verse: 0.85 }[kindOf(n)]
}
const notMeasured = partNames.filter((n) => !measured.includes(n))
if (M && notMeasured.length) note('strum not measured for: ' + notMeasured.join(', ') + ' (outside the 30 s clip) – copied from a similar part or the default')

// ---------- 8. the checks that say "listen / fix by hand"
if (M) {
  if (M.score < 0.5) note(`chords match the record weakly (score ${M.score.toFixed(2)}; a right version of a guitar song gives 0.55–0.7; percussion-heavy songs stay lower)`)
  if (M.chords_agree < 0.5) note(`only ${Math.round(M.chords_agree * 100)}% of the beats in the clip sound like the planned chord – see the bar list in the report`)
  const later = M.agree_if_plan_1_beat_later - M.chords_agree, earlier = M.agree_if_plan_1_beat_earlier - M.chords_agree
  if (Math.max(later, earlier) >= 0.08) note(`chord changes may sit 1 beat ${later > earlier ? 'later' : 'earlier'} than planned (or a chord is shorter/longer inside the loop) – see the bar list`)
  const lb = M.low_hits_per_beat, top = lb.indexOf(Math.max(...lb))
  if (top !== 0 && lb[top] - lb[0] >= 0.15) note(`the strongest low hits are on beat ${top + 1}, not beat 1 – the bar line may be ${top} beat(s) off`)
  const sc = M.speed_candidates, best = Object.entries(sc).sort((a, b) => b[1][1] - a[1][1])[0]
  if (!FIX.bpm && best[0] !== 'draft' && !['2/3', '3/2', '4/3', '3/4'].includes(best[0]) && best[1][1] - sc.draft[1] >= 0.05) note(`the speed may be ${best[1][0]} (×${best[0]}), not ${bpm.toFixed(2)} – check the same lyric line in verse 1 and verse 2`)
  if (Math.abs(M.bpm_near / bpm - 1) >= 0.04) note(`the record's speed near the draft is ${M.bpm_near}, more than 4% away from ${bpm.toFixed(2)}`)
}
if (oneLoop && !FIX.parts && !FIX.tl) note('one chord loop is used for the whole song – for a version that sounds right, write the real parts in the fix file')

// ---------- 9. the result
const capo = pageCapo(html), fret = M ? (M.key_shift <= 6 ? M.key_shift : M.key_shift - 12) : null, keySure = M && M.margin >= 0.08
if (M && keySure && fret !== capo) note(`the record sounds ${fret} fret(s) from the chord page's chords, the page says capo ${capo} – using ${fret}`)
if (M && !keySure) note('the key could not be checked clearly on the record – using the page\'s capo')
const pageShapes = pageShapesOf(html), O = [40, 45, 50, 55, 59, 64], shapes = {}
for (const c of new Set(tl.map((x) => x[0]))) {
  const sh = chordShapes(c)[0]
  shapes[c] = pageShapes[c] || (sh ? sh.frets.map((f, i) => (f < 0 ? null : O[i] + (f === 0 ? 0 : f + sh.baseFret - 1))) : null)
  if (!shapes[c]) { note('no finger shape for ' + c + ' – add it under "shapes" in the fix file'); shapes[c] = [null, null, null, null, null, null] }
}
const song = {
  title, artist, url, bpm: +bpm.toFixed(2), t0: +t0.toFixed(2), sing: +((lrc[0].t - t0) * bpm / 60).toFixed(2), tl,
  strum: 'pop', pick: 'arp', defaultKind: 'strum', patBy, pickBy: {}, volBy, strums, picks: {},
  shapes, transpose: keySure ? fret : capo, uniq: [...new Set(tl.map((x) => x[0]))].slice(0, 6), push: false, timed: true,
  bpmNote: M ? 'from the record: ' + bpm.toFixed(2) : 'from the lyric times: ' + bpm.toFixed(2), keyNote: '', style: '',
  check: M ? { score: M.score, chordsAgree: M.chords_agree, clipAt: M.clip_at_timeline_s, measuredParts: measured } : null, flags,
}
for (const k of ['sing', 'defaultKind', 'strum', 'pick', 'transpose', 'push']) if (FIX[k] != null) song[k] = FIX[k]
for (const k of ['patBy', 'pickBy', 'volBy']) if (FIX[k]) song[k] = FIX[k] // the hand version wins as a whole
for (const k of ['strums', 'picks', 'shapes']) Object.assign(song[k], FIX[k] || {})
song.flags = flags
writeFileSync(join(HERE, 'out', id + '.json'), JSON.stringify(song))

// the report: flags + what each bar of the clip sounds like next to the plan
const rep = [`${title} – ${artist}   (${id})`, `chord page: ${url}`, `speed ${song.bpm} · start ${song.t0} s · singing starts at beat ${song.sing} · key ${song.transpose} fret(s) up`, `fix file: ${existsSync(fixFile) ? 'used' : 'none'}  (tools/play-along/songs/${id}.fix.json)`, '', 'CHECK BY EAR / FIX:', ...(flags.length ? flags.map((f) => ' - ' + f) : [' - nothing flagged']), '']
if (M) {
  rep.push(`On the record (30 s clip = ${M.clip_at_timeline_s}–${(M.clip_at_timeline_s + 30).toFixed(0)} s of the timeline): score ${M.score}, chords agree on ${Math.round(M.chords_agree * 100)}% of beats`, 'speed candidates [bpm, how strongly the bar repeats]: ' + JSON.stringify(M.speed_candidates), '', 'Strum per part (hits per 16th step: 1 e & a 2 e & a 3 e & a 4 e & a):')
  for (const [n, p] of Object.entries(M.parts)) rep.push(`  ${n.padEnd(14)} ${p.bars} bars  ${p.hits16.map((v) => Math.min(9, Math.round(v * 9))).join('').replace(/(....)/g, '$1 ')} → ${strums['auto_' + n] || '(too short)'}   loud ${p.loud}`)
  rep.push('', 'Bar by bar (plan = this version, heard = the record, bass = lowest note):')
  for (const b of M.bars) rep.push(`  bar ${String(b.bar).padStart(3)} ${String(b.t).padStart(5)}s ${b.part.padEnd(12)} plan ${b.plan.join(' ').padEnd(20)} heard ${b.heard.join(' ').padEnd(20)} bass ${b.bass.join(' ')}`)
}
rep.push('', 'Parts in order: ' + tl.reduce((a, x) => (a.length && a[a.length - 1][0] === x[2] ? (a[a.length - 1][1] += x[1], a) : [...a, [x[2], x[1]]]), []).map(([n, b]) => `${n} ${b} beats`).join(' → '))
writeFileSync(join(HERE, 'out', id + '.report.txt'), rep.join('\n') + '\n')
for (const f of ['clip.mp3', 'clip.wav', 'draft.json']) if (existsSync(C(f))) unlinkSync(C(f)) // the audio is never kept

// the test page: every song in out/
const all = readdirSync(join(HERE, 'out')).filter((f) => /^[0-9a-f]{16}\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(HERE, 'out', f))))
writeFileSync(join(HERE, 'out', 'index.html'), readFileSync(join(HERE, 'template.html'), 'utf8').replace('/*SONGS*/', () => 'const SONGS = ' + JSON.stringify(all) + ';'))
console.log(`  → out/${id}.json · out/${id}.report.txt · out/index.html (${all.length} songs)` + (M ? ` · score ${M.score}, chords agree ${Math.round(M.chords_agree * 100)}%` : ''))
