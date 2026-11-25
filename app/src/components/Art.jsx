// Our own drawings for the top cards (#84). All SVG, all ours.

// Our own flame (#73): three layers that flicker. The number inside = weeks in a row.
export function BigFlame({ number }) {
  const d = 'M50 2 C53 24 84 38 84 74 C84 98 69 114 50 114 C31 114 16 98 16 74 C16 58 24 48 30 38 C32 48 36 52 41 54 C38 34 42 16 50 2 Z'
  return (
    <svg className={number > 0 ? 'big-flame lit' : 'big-flame'} viewBox="0 0 100 118" width="96" height="113" aria-hidden="true">
      <path className="fl fl-1" d={d} fill="#ff5a1f" />
      <path className="fl fl-2" d={d} fill="#ff9a2e" transform="translate(13 31) scale(0.74)" />
      <path className="fl fl-3" d={d} fill="#ffd75e" transform="translate(25 58) scale(0.5)" />
      {number > 0 && <text x="50" y="98" textAnchor="middle" fontSize="30" fontWeight="900" fill="#5a1a00">{number}</text>}
    </svg>
  )
}

// A small guitar next to "Let's play"
export function SmallGuitar({ height = 42 }) {
  return (
    <svg className="small-guitar" viewBox="8 2 78 116" width={height * 0.67} height={height} aria-hidden="true">
      <g transform="rotate(24 50 66)" strokeLinejoin="round">
        <rect x="43" y="4" width="14" height="19" rx="4" fill="#3a1660" />
        {[8, 13, 18].map((y) => <g key={y} fill="#ffe9c7"><circle cx="41" cy={y} r="2" /><circle cx="59" cy={y} r="2" /></g>)}
        <rect x="45.500" y="20" width="9" height="46" fill="#5b2a16" />
        {[27, 34, 41, 48].map((y) => <path key={y} d={`M45.500 ${y}h9`} stroke="#ffe9c7" strokeWidth="1" />)}
        <path d="M50 55 C62 53 71 59 69 69 C68 75 70 78 74 83 C83 96 75 119 50 119 C25 119 17 96 26 83 C30 78 32 75 31 69 C29 59 38 53 50 55 Z" fill="#c9702b" stroke="#5b2a16" strokeWidth="2.500" />
        <path d="M45.500 54h9v14h-9z" fill="#5b2a16" />
        <circle cx="50" cy="80" r="13" fill="#3a1660" stroke="#ffe9c7" strokeWidth="1.500" />
        <rect x="38" y="103" width="24" height="5" rx="2" fill="#5b2a16" />
        {[48, 50, 52].map((x) => <path key={x} d={`M${x} 20V104`} stroke="#ffe9c7" strokeWidth="0.600" opacity="0.8" />)}
      </g>
    </svg>
  )
}

// A guitar pick with a chord name on it
export function ChordPick({ chord, size = 54 }) {
  const name = chord.split(' / ')[0] // "F#m / Gbm" → F#m
  return (
    <svg className="art" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <g transform="rotate(-8 50 50)">
        <path d="M50 96 C36 86 8 58 6 33 C5 12 26 4 50 4 C74 4 95 12 94 33 C92 58 64 86 50 96 Z" fill="#fff6e3" />
        <path d="M50 87 C38 78 16 56 14 35 C13 18 30 12 50 12 C70 12 87 18 86 35 C84 56 62 78 50 87 Z" fill="none" stroke="#ff9a3d" strokeWidth="2" opacity="0.5" />
        <text x="50" y="53" textAnchor="middle" fontSize={name.length > 4 ? 19 : name.length > 2 ? 27 : 36} fontWeight="900" fill="#d9541e">{name}</text>
      </g>
    </svg>
  )
}

// A vinyl record (spins slowly)
export function Record({ size = 104 }) {
  return (
    <svg className="art record" viewBox="0 0 120 120" width={size} height={size} aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="#17122b" />
      {[49, 42, 35, 28].map((r) => <circle key={r} cx="60" cy="60" r={r} fill="none" stroke="#fff" strokeWidth="1" opacity="0.14" />)}
      <path d="M60 4A56 56 0 0 1 104 25L60 60ZM60 116A56 56 0 0 1 16 95L60 60Z" fill="#fff" opacity="0.09" />
      <circle cx="60" cy="60" r="21" fill="#ff6f91" />
      <path d="M60 39a21 21 0 0 1 21 21H60z" fill="#ffc75f" />
      <circle cx="60" cy="60" r="4" fill="#fff6e3" />
    </svg>
  )
}

// A piece of guitar neck with finger dots
export function Neck({ size = 100 }) {
  return (
    <svg className="art" viewBox="0 0 100 120" width={size * 0.84} height={size} aria-hidden="true">
      <g transform="rotate(10 50 60)">
        <rect x="18" y="4" width="64" height="112" rx="8" fill="#5b2a16" />
        <rect x="18" y="4" width="64" height="7" rx="3" fill="#fff6e3" />
        {[36, 61, 86].map((y) => <path key={y} d={`M18 ${y}h64`} stroke="#e8c9a0" strokeWidth="2.500" />)}
        {[25, 35, 45, 55, 65, 75].map((x, n) => <path key={x} d={`M${x} 8V116`} stroke="#fff" strokeWidth={2.200 - n * 0.250} opacity="0.75" />)}
        {[[65, 24, '#ffc75f'], [45, 49, '#ff6f91'], [35, 73, '#4fd6c4']].map(([x, y, c]) => <circle key={c} cx={x} cy={y} r="8.500" fill={c} />)}
      </g>
    </svg>
  )
}

// Night sky with a shooting star (wishlist)
export function WishStars() {
  const star = 'M0 -10 2.700 -3.500 9.500 -3 4.300 1.500 6 8.200 0 4.600 -6 8.200 -4.300 1.500 -9.500 -3 -2.700 -3.500Z'
  return (
    <svg className="art wish-stars" viewBox="0 0 110 80" width="110" height="80" aria-hidden="true">
      <path d="M76 24 10 62" stroke="#ffd75e" strokeWidth="5" strokeLinecap="round" opacity="0.35" />
      <path d="M72 16 30 38M84 34 40 62" stroke="#ffd75e" strokeWidth="2" strokeLinecap="round" opacity="0.3" />
      <path d={star} transform="translate(82 22) scale(2.100)" fill="#ffd75e" />
      <path className="tw" d={star} transform="translate(28 14) scale(0.600)" fill="#fff" />
      <path className="tw tw2" d={star} transform="translate(98 62) scale(0.700)" fill="#fff" />
      <circle className="tw" cx="52" cy="10" r="1.800" fill="#fff" /><circle className="tw tw2" cx="66" cy="70" r="1.800" fill="#fff" />
    </svg>
  )
}
