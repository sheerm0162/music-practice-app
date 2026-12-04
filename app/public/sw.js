// Service worker (#48): saves the app's own files on the phone so the app OPENS with no internet.
// - Pages (index.html): internet first (to get updates), the saved copy when offline.
// - App files (/assets/… have a unique name per version) and fonts: the saved copy first.
// - Other own files (pictures, icons – same name when they change): internet first, saved copy offline.
// - Supabase (login, my data) is NEVER saved here – the app handles that itself.
const CACHE = 'guitar-v5' // v5: the pick icons (#267); v2: also saves the app's code files at install (#51); v3: clears old case-study pictures (#166); v4: + the main app file (#167)
const START = ['/', '/manifest.webmanifest', '/icon-192.png', '/icon-180.png', '/favicon.svg']

// Install: save the start files AND the app's code (JS/CSS in /assets/, fonts) that the page needs.
// Without the code files the iPhone opens an empty page offline after the app was fully closed (#51).
async function saveAppFiles() {
  const c = await caches.open(CACHE)
  await c.addAll(START)
  const html = await (await c.match('/')).text()
  const files = [...new Set(html.match(/\/assets\/[^"'\s)]+/g) || [])]
  await c.addAll(files)
  // The main app is a separate file (#167), named inside the first JS file – save it too, so the app opens offline
  for (const f of files.filter((f) => f.endsWith('.js'))) {
    const code = await (await c.match(f)).text()
    // Vite names it relative to the JS file: import(`./MainApp-abc123.js`) → /assets/MainApp-abc123.js
    const more = [...new Set([...code.matchAll(/\.\/([\w-]+\.(?:js|css))/g)].map((m) => '/assets/' + m[1]))].filter((m) => !files.includes(m))
    await c.addAll(more)
  }
  // Google Fonts stylesheet (another site → saved as-is, "opaque")
  for (const url of html.match(/https:\/\/fonts\.googleapis\.com\/css2[^"']+/g) || []) {
    const href = url.replace(/&amp;/g, '&')
    try {
      await c.put(href, await fetch(href, { mode: 'no-cors' }))
    } catch {
      /* fonts are nice-to-have */
    }
  }
}

self.addEventListener('install', (e) => {
  e.waitUntil(saveAppFiles().then(() => self.skipWaiting()))
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

async function saveCopy(request, response) {
  if (response && (response.ok || response.type === 'opaque')) {
    const c = await caches.open(CACHE)
    await c.put(request, response.clone())
  }
  return response
}

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)

  // Pages: internet first, saved copy when offline (any page → the app's index.html)
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((res) => saveCopy('/', res))
        .catch(() => caches.match('/', { ignoreVary: true }))
        .then((res) => res || Response.error())
    )
    return
  }

  // Our files + Google Fonts: saved copy first, otherwise download and save
  const ours = url.origin === self.location.origin
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com'
  // Files that keep the same name when they change (case-study pictures, icons…): internet first, saved copy offline (#166)
  if (ours && !url.pathname.startsWith('/assets/')) {
    e.respondWith(fetch(req).then((res) => saveCopy(req, res)).catch(() => caches.match(req, { ignoreVary: true }).then((res) => res || Response.error())))
    return
  }
  if (ours || fonts) {
    // ignoreVary: the browser asks for code files a bit differently than we saved them – still the same file
    e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fetch(req).then((res) => saveCopy(req, res))))
  }
  // everything else (Supabase…) goes straight to the internet
})
