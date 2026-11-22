// Our music mascot (#42): a cute guitar pick with a face. Drawn by us (SVG) – 100% our own.
// The Pixel design shows a pixel-art version instead (CSS hides one of the two: .m-smooth / .m-pixel).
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

// Pixel version (14 x 14 grid): # = outline, o = body, h = light shine
const PIXEL_PICK = [
  '....######....',
  '..##hhoooo##..',
  '.#hhoooooooo#.',
  '#hooooooooooo#',
  '#hooooooooooo#',
  '#oooooooooooo#',
  '#oooooooooooo#',
  '.#oooooooooo#.',
  '.#oooooooooo#.',
  '..#oooooooo#..',
  '...#oooooo#...',
  '....#oooo#....',
  '.....#oo#.....',
  '......##......',
]
// Face pixels per mood: [column, row]
const EYES = [[4, 4], [4, 5], [9, 4], [9, 5]]
const CLOSED_EYES = [[3, 5], [4, 4], [5, 5], [8, 5], [9, 4], [10, 5]]
const SMILE = [[5, 8], [8, 8], [6, 9], [7, 9]]
const OPEN_MOUTH = [[6, 8], [7, 8], [6, 9], [7, 9]]
// Little flame in the corner (fire mood): r = red, y = yellow
const FLAME = ['..r.', '.rr.', 'ryrr', 'ryyr', '.rr.']

function PixelPick({ light, dark, mood }) {
  const cells = []
  PIXEL_PICK.forEach((line, y) =>
    [...line].forEach((c, x) => {
      if (c === '.') return
      cells.push(<rect key={`b${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={c === '#' ? '#16132a' : c === 'h' ? '#fff' : light} opacity={c === 'h' ? 0.75 : 1} />)
    })
  )
  // a darker bottom half gives the "solid" 2-tone pixel look
  PIXEL_PICK.forEach((line, y) =>
    [...line].forEach((c, x) => {
      if (c === 'o' && y >= 9) cells.push(<rect key={`d${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill={dark} />)
    })
  )
  const face = [...(mood === 'cool' ? CLOSED_EYES : EYES), ...(mood === 'wow' ? OPEN_MOUTH : SMILE)]
  face.forEach(([x, y]) => cells.push(<rect key={`f${x}-${y}`} x={x} y={y} width="1.02" height="1.02" fill="#16132a" />))
  if (mood === 'fire') {
    FLAME.forEach((line, y) =>
      [...line].forEach((c, x) => {
        if (c !== '.') cells.push(<rect key={`r${x}-${y}`} x={x + 12} y={y} width="1.02" height="1.02" fill={c === 'r' ? '#ff4d2e' : '#ffd23d'} />)
      })
    )
  }
  return (
    <g className="m-pixel" transform="translate(0 2) scale(6.25)" shapeRendering="crispEdges">
      {cells}
    </g>
  )
}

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
      <g className="m-smooth">
      {mood === 'fire' && (
        <g>
          <path d="M50 2 C62 18 80 22 82 44 C84 60 70 72 50 72 C30 72 16 60 18 44 C20 26 36 22 50 2 Z" className="m-flame" fill="#ff7a2e" />
          <path className="m-flame2" d="M50 14 C58 26 70 30 70 46 C70 58 60 64 50 64 C40 64 30 58 30 46 C30 32 42 28 50 14 Z" fill="#ffc23d" />
        </g>
      )}
      <path className="m-body" d={PICK} fill={`url(#${id})`} transform={mood === 'fire' ? 'translate(10 18) scale(0.8)' : undefined} />
      <g transform={mood === 'fire' ? 'translate(10 18) scale(0.8)' : undefined}>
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
      </g>
      <PixelPick light={light} dark={dark} mood={mood} />
    </svg>
  )
}
