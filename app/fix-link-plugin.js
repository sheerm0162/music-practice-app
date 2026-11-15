// "Fix link" helper – runs inside the local dev server (npm run dev), not in the browser.
// The browser can't read Tab4u / Ultimate Guitar pages itself (the sites block it), so the app
// sends the link here; this code reads the page, takes the CHORD NAMES only (no lyrics),
// and saves them to data/link-fixes.json. Fixed links always win over the automatic ones.
//
// POST /api/fix-link  { key: "title|artist", url: "https://..." }   -> save the fix
// POST /api/fix-link  { key: "title|artist", url: "" }              -> remove the fix
import fs from 'node:fs'
import path from 'node:path'

const FIXES = path.resolve(import.meta.dirname, '../data/link-fixes.json')

// Same rules as tools/fetch_chords.py
const OPEN_CHORDS = new Set([
  'C', 'D', 'E', 'G', 'A', 'Am', 'Em', 'Dm',
  'A7', 'B7', 'C7', 'D7', 'E7', 'G7', 'Am7', 'Em7', 'Dm7', 'Cmaj7', 'Fmaj7', 'Gmaj7',
  'Cadd9', 'Dsus2', 'Dsus4', 'Asus2', 'Asus4', 'Esus4', 'Gsus4', 'E5', 'A5', 'D5',
])
const CHORD_RE = /^[A-G][#b]?(?:m|maj|min|dim|aug|sus|add|M|\+|°)*\d*(?:(?:sus|add|maj|b|#|\+|-)?\d+)*\+?(?:\/[A-G][#b]?)?$/

const unescape = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

function unique(chords) {
  const out = []
  for (let c of chords) {
    c = unescape(c).trim()
    if (CHORD_RE.test(c) && !out.includes(c)) out.push(c)
  }
  return out
}

function difficulty(chords) {
  const other = chords.filter((c) => !OPEN_CHORDS.has(c))
  if (!other.length && chords.length <= 5) return 'easy'
  if (chords.length > 8 || other.length >= 3) return 'hard'
  return 'medium'
}

function readTab4u(page) {
  const chords = [...page.matchAll(/class="c_C">(.*?)<\/span>/g)].map((m) => m[1])
  const capo = page.match(/קאפו\s*(?:על\s*)?(\d+)|[Cc]apo\s*(\d+)/)
  return { chords: unique(chords), capo: capo ? Number(capo[1] || capo[2]) : 0 }
}

function readUG(page) {
  const m = page.match(/class="js-store" data-content="([^"]+)"/)
  if (!m) return { chords: [], capo: 0 }
  const tab = JSON.parse(unescape(m[1])).store.page.data.tab_view
  const content = tab?.wiki_tab?.content || ''
  return {
    chords: unique([...content.matchAll(/\[ch\](.*?)\[\/ch\]/g)].map((x) => x[1])),
    capo: Number(tab?.meta?.capo || 0),
  }
}

async function fixLink({ key, url }) {
  const fixes = fs.existsSync(FIXES) ? JSON.parse(fs.readFileSync(FIXES, 'utf8')) : {}
  if (!url) {
    delete fixes[key]
  } else {
    const site = url.includes('tab4u.com') ? 'Tab4u' : url.includes('ultimate-guitar.com') ? 'Ultimate Guitar' : null
    if (!site) throw new Error('Only Tab4u or Ultimate Guitar links work')
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124 Safari/537.36' },
    })
    if (!res.ok) throw new Error(`The site answered ${res.status}`)
    const page = await res.text()
    const { chords, capo } = site === 'Tab4u' ? readTab4u(page) : readUG(page)
    if (!chords.length) throw new Error('No chords found on this page')
    fixes[key] = { url, site, chords, capo, difficulty: difficulty(chords), fixedAt: new Date().toISOString().slice(0, 10) }
  }
  fs.writeFileSync(FIXES, JSON.stringify(fixes, null, 1))
  return fixes[key] || null
}

export default function fixLinkPlugin() {
  return {
    name: 'fix-link',
    configureServer(server) {
      server.middlewares.use('/api/fix-link', (req, res) => {
        let body = ''
        req.on('data', (d) => (body += d))
        req.on('end', async () => {
          res.setHeader('Content-Type', 'application/json')
          try {
            res.end(JSON.stringify({ ok: true, fix: await fixLink(JSON.parse(body)) }))
          } catch (e) {
            res.statusCode = 400
            res.end(JSON.stringify({ ok: false, error: e.message }))
          }
        })
      })
    },
  }
}
