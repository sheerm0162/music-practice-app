// Per demo song: page parts with their chord rows (chord names only), lyric line TIMES (no words), speeds, capo, audio check
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const { pageUnits, lrcLines, pageCapo } = await import('../playtest/lib.mjs')
const A = '../auto/cache/'
const g = JSON.parse(readFileSync('gather.json'))
const out = {}
for (const r of g) {
  let html, lrc, dz = {}, lrcDur
  if (r.k) { html = readFileSync(A + 'page/' + r.k + '.html', 'utf8'); const L = JSON.parse(readFileSync(A + 'lrc/' + r.k + '.json')); lrc = L.lrc; lrcDur = L.duration; dz = existsSync(A + 'dz/' + r.k + '.json') ? JSON.parse(readFileSync(A + 'dz/' + r.k + '.json')) : {} }
  else { const k = 'd' + createHash('md5').update(r.key).digest('hex').slice(0, 15); html = readFileSync('dl/' + k + '.html', 'utf8'); const x = JSON.parse(readFileSync('dl/' + k + '.json')); lrc = x.lrc; lrcDur = x.lrcDuration; dz = x.dz }
  const units = pageUnits(html), L = lrcLines(lrc).filter((l) => l.text)
  const parts = []; let cur = null
  for (const u of units) {
    if (!cur || cur.s !== u.section) { cur = { s: u.section, rows: [] }; parts.push(cur) }
    cur.rows.push(u.kind === 'bar' ? '|' + u.chord + (u.beats !== 4 ? ':' + u.beats : '') : u.chords.map((c) => c.chord).join(' '))
  }
  const times = L.map((l) => +l.t.toFixed(1)), words = L.map((l) => l.text.split(/\s+/).length)
  const gaps = times.slice(1).map((t, i) => [times[i], +(t - times[i]).toFixed(1)]).filter(([, d]) => d > 7)
  out[r.key] = { capo: pageCapo(html), audio: r.audio, dz: { bpm: dz.bpm, dur: dz.duration }, lrcDur, nLines: times.length, first: times[0], times, words, gaps, parts: parts.map((p) => `[${p.s}] ` + p.rows.join(' / ')) }
}
writeFileSync('summary.json', JSON.stringify(out, null, 1))
for (const [k, v] of Object.entries(out)) console.log(k, '| capo', v.capo, '| audio', v.audio?.audio_bpm, 'shift', v.audio?.shift, 'score', v.audio?.score, '| dz', v.dz.bpm, v.dz.dur, '| lrc', v.nLines, 'lines, first', v.first, 'dur', v.lrcDur)
