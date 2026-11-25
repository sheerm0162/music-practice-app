// Our music mascot (#42): a cute guitar pick with a face. Drawn by us (SVG) – 100% our own.
// mood: happy | cool (eyes closed, smiling) | wow (round mouth) | fire (with flames behind – for the streak)
const COLORS = {
  purple: ['#8f63ef', '#6c3fd6'],
  pink: ['#ff8fb4', '#ef5d92'],
  orange: ['#ffa24d', '#ff7a2e'],
  teal: ['#45d1c3', '#1faea6'],
  blue: ['#7f9cff', '#5577ee'],
}

// Guitar pick: wide rounded top, soft point at the bottom
const PICK = 'M50 92 C38 84 12 58 10 34 C8 14 28 6 50 6 C72 6 92 14 90 34 C88 58 62 84 50 92 Z'

// Fire with three tongues (#70)
const FLAME = 'M50 0 C54 16 66 20 70 32 C75 27 77 20 75 12 C89 24 97 42 95 62 C93 84 74 98 50 98 C26 98 7 84 5 62 C3 42 11 24 25 12 C23 20 25 27 30 32 C34 20 46 16 50 0 Z'

export default function Mascot({ color = 'purple', mood = 'happy', size = 72, className = '' }) {
  const [light, dark] = COLORS[color] || COLORS.purple
  const id = `pick-${color}`
  return (
    <svg className={'mascot ' + className} width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      {mood === 'fire' && (
        <g>
          <path className="m-flame" d={FLAME} fill="#ff5a1f" />
          <path className="m-flame2" d={FLAME} fill="#ffb52e" transform="translate(12 22) scale(0.76)" />
          <path className="m-flame2" d={FLAME} fill="#ffe27a" transform="translate(24 42) scale(0.52)" />
        </g>
      )}
      <path className="m-body" d={PICK} fill={`url(#${id})`} transform={mood === 'fire' ? 'translate(23 41) scale(0.54)' : undefined} />
      <g transform={mood === 'fire' ? 'translate(23 41) scale(0.54)' : undefined}>
        {mood === 'cool' ? (
          <>
            <path d="M30 40 q6 -6 12 0" className="m-line" stroke="#1c1830" strokeWidth="4" fill="none" strokeLinecap="round" />
            <path d="M58 40 q6 -6 12 0" className="m-line" stroke="#1c1830" strokeWidth="4" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="36" cy="40" className="m-eye" rx="7" ry="8.5" fill="#1c1830" />
            <ellipse cx="64" cy="40" className="m-eye" rx="7" ry="8.5" fill="#1c1830" />
            <circle cx="38.5" cy="37" className="m-shine" r="2.6" fill="#fff" />
            <circle cx="66.5" cy="37" className="m-shine" r="2.6" fill="#fff" />
          </>
        )}
        {mood === 'wow' ? (
          <ellipse cx="50" cy="58" className="m-eye" rx="5" ry="6" fill="#1c1830" />
        ) : (
          <path d="M42 54 q8 8 16 0" className="m-line" stroke="#1c1830" strokeWidth="4" fill="none" strokeLinecap="round" />
        )}
        <circle cx="26" cy="52" className="m-cheek" r="4.5" fill="#fff" opacity="0.35" />
        <circle cx="74" cy="52" className="m-cheek" r="4.5" fill="#fff" opacity="0.35" />
      </g>
    </svg>
  )
}
