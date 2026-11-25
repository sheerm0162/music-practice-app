// My songbook (#74): Want to learn (wish) → Learning → Learned (known). One stage per song.
export const STAGES = [
  { id: 'wish', label: 'Want to learn', icon: 'star' },
  { id: 'learning', label: 'Learning', icon: 'book' },
  { id: 'known', label: 'Learned', icon: 'check' },
]

// Old marks can have two flags (known + wish) → the furthest one counts.
export function stageOf(mark = {}) {
  return mark.known ? 'known' : mark.learning ? 'learning' : mark.wish ? 'wish' : null
}

// New marks with this song on a stage (null = no stage).
export function withStage(marks, key, stage) {
  return { ...marks, [key]: stage ? { [stage]: true } : {} }
}
