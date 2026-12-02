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

// The same, for songs that are best on an electric guitar (our own shape)
export function ElectricGuitar({ height = 42 }) {
  return (
    <svg className="small-guitar" viewBox="8 2 78 116" width={height * 0.67} height={height} aria-hidden="true">
      <g transform="rotate(24 50 66)" strokeLinejoin="round">
        <path d="M45 23 43.500 8 Q44 3 50 2 L56 1 Q58 6 56 11 L55 23Z" fill="#ffe9c7" stroke="#5b2a16" strokeWidth="1.500" />
        {[6, 9.500, 13, 16.500, 20].map((y) => <circle key={y} cx="41.500" cy={y} r="1.700" fill="#fff" />)}
        <rect x="46" y="21" width="8" height="54" fill="#5b2a16" />
        {[27, 33, 39, 45, 51, 57].map((y) => <path key={y} d={`M46 ${y}h8`} stroke="#ffe9c7" strokeWidth="1" />)}
        <path d="M46 68 C44 66 43 58 37 53 C32 50 28 54 29 61 C30 69 31 74 28 82 C23 95 26 116 47 118 C70 120 79 104 73 90 C70 82 68 77 70 70 C71 64 67 60 62 63 C57 66 57 68 54 68Z" fill="#e23d4f" stroke="#6d1424" strokeWidth="2.500" />
        <path d="M54 71 C59 72 63 69 65 71 C66 78 66 84 68 92 C69 100 64 106 57 104 L44 101 L44 71Z" fill="#fff6e3" opacity="0.95" />
        {[77, 86, 95].map((y) => <rect key={y} x="42.500" y={y} width="15" height="4.500" rx="2" fill="#2a1620" />)}
        <rect x="43.500" y="104" width="13" height="4" rx="1.500" fill="#c9ccd6" />
        <circle cx="62.500" cy="91" r="2" fill="#2a1620" /><circle cx="63" cy="98" r="2" fill="#2a1620" />
        {[48, 50, 52].map((x) => <path key={x} d={`M${x} 12V105`} stroke="#fff" strokeWidth="0.600" opacity="0.8" />)}
      </g>
    </svg>
  )
}

// A guitar pick with a chord name on it
export function ChordPick({ chord, size = 54 }) {
  const name = chord?.split(' / ')[0] // "F#m / Gbm" → F#m · no chord = a smile
  return (
    <svg className="art" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <g>
        <path d="M50 96 C36 86 8 58 6 33 C5 12 26 4 50 4 C74 4 95 12 94 33 C92 58 64 86 50 96 Z" fill="#fff6e3" />
        <path d="M50 87 C38 78 16 56 14 35 C13 18 30 12 50 12 C70 12 87 18 86 35 C84 56 62 78 50 87 Z" fill="none" stroke="#ff9a3d" strokeWidth="2" opacity="0.5" />
        {name ? (
          <text x="50" y="53" textAnchor="middle" fontSize={name.length > 4 ? 19 : name.length > 2 ? 27 : 36} fontWeight="900" fill="#d9541e">{name}</text>
        ) : (
          <g fill="#1c1830"> {/* the same face as our mascot */}
            <ellipse cx="36" cy="40" rx="7" ry="8.5" />
            <ellipse cx="64" cy="40" rx="7" ry="8.5" />
            <circle cx="38.5" cy="37" r="2.6" fill="#fff" />
            <circle cx="66.5" cy="37" r="2.6" fill="#fff" />
            <path d="M42 54 q8 8 16 0" stroke="#1c1830" strokeWidth="4" fill="none" strokeLinecap="round" />
            <circle cx="26" cy="52" r="4.5" fill="#ff8fb4" opacity="0.6" />
            <circle cx="74" cy="52" r="4.5" fill="#ff8fb4" opacity="0.6" />
          </g>
        )}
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

// Wishlist: thin record lines that run off the card, with one small gold star
export function WishLines() {
  return (
    <svg className="wish-lines" viewBox="0 0 240 240" width="240" height="240" aria-hidden="true">
      {[34, 50, 66, 82, 98, 114].map((r, n) => <circle key={r} cx="120" cy="120" r={r} fill="none" stroke="#e9cf95" strokeWidth="1" opacity={0.5 - n * 0.075} />)}
      <path d="M120 106 124.100 115.200 134.200 116.200 126.600 122.800 128.800 132.600 120 127.500 111.200 132.600 113.400 122.800 105.800 116.200 115.900 115.200Z" fill="#e9cf95" />
    </svg>
  )
}

// A metronome (#114)
export function MetronomeArt({ size = 92 }) {
  return (
    <svg className="art" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <path d="M36 10h28l18 80H18z" fill="#fff4e8" />
      <path d="M40 18h20l13 58H27z" fill="#ffd2c2" />
      <rect x="14" y="84" width="72" height="10" rx="5" fill="#fff4e8" />
      <g className="metro-arm"><path d="M50 76 L66 26" stroke="#7b1f55" strokeWidth="5" strokeLinecap="round" /><rect x="58" y="38" width="12" height="9" rx="2" fill="#7b1f55" transform="rotate(18 64 42)" /></g>
      <circle cx="50" cy="76" r="5" fill="#7b1f55" />
    </svg>
  )
}

// (#204) A stage with a spotlight on an empty mic
export function StageArt() {
  return (
    <svg className="stage-art" viewBox="0 0 260 86" width="100%" height="86" aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <path className="stage-beam" d="M118 0h24l40 80H78z" fill="#ffe9a6" opacity=".22" />
      <ellipse cx="130" cy="80" rx="56" ry="6" fill="#ffe9a6" opacity=".45" />
      <rect x="128" y="30" width="4" height="48" fill="#cfc7e8" />
      <rect x="118" y="76" width="24" height="4" rx="2" fill="#cfc7e8" />
      <rect x="124" y="18" width="12" height="16" rx="6" fill="#ece7fb" />
      <text x="44" y="54" fontSize="18" fill="#ffc23d">♪</text>
      <text x="206" y="40" fontSize="15" fill="#f06a9a">♫</text>
    </svg>
  )
}
