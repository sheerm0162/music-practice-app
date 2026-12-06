import { readFileSync } from 'node:fs'
// Tab4u page → rows: {type:'chords', items:[{chord,col}], text} | {type:'lyric', text} | {type:'label', text}
export function parseTab4u(html) {
  const body = html.slice(html.indexOf('songContentTPL'))
  const rows = []
  for (const m of body.matchAll(/<td class="(song|chords_en|chords)"[^>]*>([\s\S]*?)<\/td>|(<\/table>)/g)) {
    if (m[3]) { if (rows.length && rows[rows.length - 1].type !== 'gap') rows.push({ type: 'gap' }); continue } // a new table = a new section
    const cls = m[1]
    if (cls === 'song') {
      const text = m[2].replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim()
      if (!text) { rows.push({ type: 'gap' }); continue }
      rows.push({ type: /^[^a-zא-ת]*([a-z א-ת-]+\d?\s*:|\[.*\])\s*$/i.test(text) && text.length < 25 ? 'label' : 'lyric', text })
    } else {
      let s = m[2].replace(/<span[^>]*class="c_C"[^>]*>(.*?)<\/span>/g, '\u0001$1\u0002').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\n|\t/g, '')
      const items = []; let col = 0, out = ''
      for (let i = 0; i < s.length; i++) {
        if (s[i] === '\u0001') { const j = s.indexOf('\u0002', i); items.push({ chord: s.slice(i + 1, j), col: out.length }); out += s.slice(i + 1, j); i = j } else out += s[i]
      }
      rows.push({ type: 'chords', items, text: out.trimEnd(), bars: (out.match(/\|/g) || []).length })
    }
  }
  return rows
}
if (process.argv[1]?.endsWith("parse.mjs") && process.argv[2]) for (const r of parseTab4u(readFileSync(process.argv[2], 'utf8'))) console.log(r.type.padEnd(6), r.type === 'chords' ? r.text : r.text)
