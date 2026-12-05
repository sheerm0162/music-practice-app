import { supabase } from '../supabase.js'

// (#270) Read a playlist link on our server → { csv, capped }. Used by the setup, Replace / Add in Profile and
// "Update my playlist" (#271). YouTube / YouTube Music → api/youtube-playlist · Apple Music → api/apple-playlist (300 songs).
// A failed read throws an Error with the text to show; err.fallback = true → offer the file steps instead.
export const isYouTube = (l) => /^https?:\/\/([a-z]+\.)?(youtube\.com|youtu\.be)\//i.test(String(l).trim())

export async function fetchPlaylistCsv(source, link) {
  const api = source === 'apple' ? '/api/apple-playlist' : '/api/youtube-playlist'
  const token = (await supabase.auth.getSession()).data.session?.access_token
  const res = await fetch(api, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ url: String(link).trim() }) }).catch(() => null)
  const out = res ? await res.json().catch(() => ({})) : { error: "Couldn't reach the app's server. Check the internet and try again." }
  if (!res?.ok || !out.csv) {
    const err = new Error(out.error || (source === 'apple' ? "We couldn't read this link. Use a file instead." : 'Something went wrong. Try again.'))
    err.fallback = source === 'apple' && (!!out.fallback || (!!res && res.status >= 500))
    throw err
  }
  return { csv: out.csv, capped: !!out.capped }
}

// (#271) The links I used, saved so "Update my playlist" can read them again. Replace → only the new link; Add → added.
// Files (Spotify, big Apple playlists) have no link, so they can't be read again by themselves.
export function rememberLink(links, meta, mode) {
  // only links our server can read again (on my computer the Spotify script link can't be)
  if (!meta?.link || !['youtube', 'apple'].includes(meta.source)) return mode === 'replace' ? [] : links || []
  const entry = { source: meta.source, link: meta.link.trim() }
  if (mode === 'replace') return [entry]
  return [...(links || []).filter((l) => l.link !== entry.link), entry]
}
