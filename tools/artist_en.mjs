// (#242) Hebrew artists' English names → app/src/logic/artist-en.js (used only to LOOK UP songs).
// Source: data/artist-en.json – Wikidata (CC0) + MusicBrainz (CC0) names, checked by hand; wrong hits removed.
// Only names that SOUND different from the Hebrew are kept ('Itay Levi' ≠ 'איתי לוי': the sound key reads לוי as
// 'l', Levi as 'lv'). (#249) Artists whose English name sounds the SAME go to SAME_SOUND: an all-Hebrew song by them
// also tries its own sound key, to find the library's 'אם תרצי | Hanan Ben Ari'.
// Run: node tools/artist_en.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { skeleton } from '../app/src/logic/soundkey.js'
const ROOT = fileURLToPath(new URL('..', import.meta.url))
const list = JSON.parse(readFileSync(ROOT + 'data/artist-en.json'))
const out = {}
const same = [] // (#249) artists with an English name that sounds the SAME ('Hanan Ben Ari' = חנן בן ארי)
for (const x of list) {
  const en = x.en.filter((e) => skeleton(e) !== skeleton(x.he))
  if (en.length) out[x.he] = en
  if (en.length < x.en.length) same.push(x.he)
}
writeFileSync(ROOT + 'app/src/logic/artist-en.js',
  "// Made by tools/artist_en.mjs (#242) – Hebrew artist → English names that SOUND different. Don't edit by hand.\n" +
  'export default {\n' + Object.keys(out).sort().map((k) => JSON.stringify(k) + ': ' + JSON.stringify(out[k])).join(',\n') + ',\n}\n' +
  '// (#249) Hebrew artists whose English name SOUNDS the same – an all-Hebrew song also tries its own sound key\n' +
  'export const SAME_SOUND = new Set(' + JSON.stringify(same.sort()) + ')\n')
console.log(Object.keys(out).length, 'artists ·', Object.values(out).flat().length, 'English names ·', same.length, 'same-sound artists → app/src/logic/artist-en.js')
