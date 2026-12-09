// Pick, per song and per part, the loop variant that matches the record's audio clearly better (+0.04) than my first version
import { readFileSync, writeFileSync } from 'node:fs'
const S = JSON.parse(readFileSync('scores.json')), choice = {}
for (const [k, r] of Object.entries(S)) {
  if (!r.vars) continue
  const base = r.vars.orig, pick = {}
  for (const [v, sc] of Object.entries(r.vars)) {
    if (v === 'orig' || sc < base + 0.04) continue
    const [part, how] = v.split(':')
    if (!pick[part] || sc > r.vars[part + ':' + pick[part]]) pick[part] = how
  }
  if (Object.keys(pick).length) choice[k] = pick
  console.log(k.padEnd(48), 'audio match', base, Object.keys(pick).length ? '→ ' + Object.entries(pick).map(([p, h]) => `${p} ${h} (${r.vars[p + ':' + h]})`).join(', ') : '(keep)', r.key_best !== r.key_used ? `| audio key ${r.key_best}` : '')
}
writeFileSync('choice.json', JSON.stringify(choice, null, 1))
