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

// A sun that rises and shines where you learned a song.
export function sun(x = window.innerWidth / 2, y = window.innerHeight / 2) {
  if (calm()) return
  const el = document.createElement('div')
  el.className = 'fx-sun'
  el.style.left = x + 'px'
  el.style.top = y + 'px'
  const rays = Array.from({ length: 12 }, (_, i) => `<path d="M-5 -46 L0 -78 L5 -46 Z" transform="rotate(${i * 30})"/>`).join('')
  el.innerHTML = `<svg viewBox="-80 -80 160 160" width="190" height="190"><g class="fx-rays" fill="#ffb52e">${rays}</g><circle r="38" fill="#ffc83d"/><circle r="30" fill="#ffdc6b"/><path d="M-13 -5v.1M13 -5v.1" stroke="#7a4a00" stroke-width="7" stroke-linecap="round"/><path d="M-11 8q11 11 22 0" stroke="#7a4a00" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`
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
