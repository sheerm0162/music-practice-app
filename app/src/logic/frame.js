// Can this song's chord page be shown inside the app (#67)? Only exact Tab4u song pages:
// Ultimate Guitar blocks frames. Since #163 also in the public demo + case study (Sheer's choice,
// knowing Tab4u's terms §6 risk). Undo for the demo: return false when isDemo().
export function canFrame(song) {
  return /^https:\/\/www\.tab4u\.com\/tabs\//.test(song.url || '')
}

// Hebrew letters in the link = right-to-left lyrics (the frame is cropped differently)
export function isHebrewPage(song) {
  return /%D7|[א-ת]/i.test(song.url || '')
}
