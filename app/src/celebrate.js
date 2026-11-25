// Small fun effects, drawn by us (#73). Nothing moves if the user asked their device for less motion.
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const COLORS = ['#7b4ae2', '#f06a9a', '#ff8a3d', '#ffc23d', '#22b8b0', '#5b7cf0']

// Confetti made of paper pieces and little guitar picks.
export function confetti(amount = 110) {
  if (calm()) return
  const canvas = document.createElement('canvas')
  canvas.className = 'fx-canvas'
  const w = (canvas.width = window.innerWidth)
  const h = (canvas.height = window.innerHeight)
  document.body.append(canvas)
  const ctx = canvas.getContext('2d')
  const bits = Array.from({ length: amount }, (_, i) => ({
    x: w / 2 + (Math.random() - 0.5) * 80, y: h * 0.45,
    vx: (Math.random() - 0.5) * 15, vy: -7 - Math.random() * 12,
    size: 6 + Math.random() * 7, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 0.3,
    color: COLORS[i % COLORS.length], pick: i % 4 === 0,
  }))
  const start = performance.now()
  let last = start
  function frame(now) {
    const t = now - start
    const k = Math.min(2, (now - last) / 16.7) // same speed on every screen
    last = now
    ctx.clearRect(0, 0, w, h)
    ctx.globalAlpha = Math.max(0, Math.min(1, (2300 - t) / 600))
    for (const b of bits) {
      b.vy += 0.42 * k
      b.vx *= 0.985
      b.x += b.vx * k
      b.y += b.vy * k
      b.turn += b.spin * k
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(b.turn)
      ctx.fillStyle = b.color
      if (b.pick) {
        ctx.beginPath()
        ctx.moveTo(0, b.size)
        ctx.quadraticCurveTo(-b.size * 1.5, -b.size * 0.6, 0, -b.size * 0.8)
        ctx.quadraticCurveTo(b.size * 1.5, -b.size * 0.6, 0, b.size)
        ctx.fill()
      } else ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2)
      ctx.restore()
    }
    if (t < 2300) requestAnimationFrame(frame)
    else canvas.remove()
  }
  requestAnimationFrame(frame)
}

// You learned a song: a check badge pops where you marked it, a ring spreads, and music notes fly out (#79).
export function learned(x = window.innerWidth / 2, y = window.innerHeight / 2) {
  if (calm()) return
  const el = document.createElement('div')
  el.className = 'fx-learned'
  el.style.left = Math.min(Math.max(x, 100), window.innerWidth - 100) + 'px' // never outside the screen
  el.style.top = Math.max(y, 100) + 'px'
  const notes = Array.from({ length: 10 }, (_, i) => {
    const angle = (i / 10) * Math.PI * 2 - Math.PI / 2
    const far = i % 2 ? 78 : 62
    return `<g class="fx-note" style="--x:${Math.round(Math.cos(angle) * far)}px;--y:${Math.round(Math.sin(angle) * far)}px;--r:${i % 2 ? 24 : -24}deg" fill="${COLORS[i % COLORS.length]}"><ellipse cx="-3" cy="6" rx="5.5" ry="4.500" transform="rotate(-18 -3 6)"/><path d="M0.500 6V-11c4 1 7 4 7 8-2-2-4-3-5-3v12z"/></g>`
  }).join('')
  el.innerHTML = `<svg viewBox="-100 -100 200 200" width="200" height="200"><circle class="fx-ring" r="36" fill="none" stroke="#22b8b0" stroke-width="5"/>${notes}<g class="fx-badge"><circle r="34" fill="#22b8b0"/><path class="fx-check" d="M-15 1l10 11 20-22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`
  document.body.append(el)
  setTimeout(() => el.remove(), 1500)
}

// A short message at the bottom, with Undo.
export function toast(text, undo) {
  document.querySelector('.fx-toast')?.remove()
  const el = document.createElement('div')
  el.className = 'fx-toast'
  el.setAttribute('role', 'status')
  el.append(text)
  if (undo) {
    const b = document.createElement('button')
    b.textContent = 'Undo'
    b.onclick = () => { undo(); el.remove() }
    el.append(b)
  }
  document.body.append(el)
  setTimeout(() => el.remove(), 4500)
}
