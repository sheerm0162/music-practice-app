// Can this song's chord page be shown inside the app (#67)? Only exact Tab4u song pages:
// Ultimate Guitar blocks frames. Not in the public demo – only for logged-in users.
import { isDemo } from '../demo.js'

export function canFrame(song) {
  return !isDemo() && /^https:\/\/www\.tab4u\.com\/tabs\//.test(song.url || '')
}

// Hebrew letters in the link = right-to-left lyrics (the frame is cropped differently)
export function isHebrewPage(song) {
  return /%D7|[א-ת]/i.test(song.url || '')
}
