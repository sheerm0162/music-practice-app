// (#247) AZChords artist list for the online search: artist name (letters only) → their page. From the site's own
// sitemap (sitemaps are meant for programs; robots.txt allows artist and song pages). One request.
// Run: node tools/azchords_artists.mjs → app/api/_azchords-artists.js
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const OUT = fileURLToPath(new URL('../app/api/_azchords-artists.js', import.meta.url))
const res = await fetch('https://www.azchords.com/assets/sitemap/sitemap_azc_s.xml', { headers: { 'User-Agent': 'GuitarPracticeTool/0.6 (personal learning project)' } })
if (!res.ok) throw new Error('HTTP ' + res.status)
const map = {}
for (const [, folder, name, id] of (await res.text()).matchAll(/<loc>https:\/\/www\.azchords\.com\/([a-z]|0-9)\/([a-z0-9]+)-tabs-(\d+)\.html<\/loc>/g)) {
  map[name] ||= `${folder}/${name}-tabs-${id}` // 'pink' → 'p/pink-tabs-3039'
}
writeFileSync(OUT, "// Made by tools/azchords_artists.mjs (#247) – AZChords artist (letters only) → page. Don't edit by hand.\nexport default " + JSON.stringify(map) + '\n')
console.log(Object.keys(map).length, 'artists →', OUT)
