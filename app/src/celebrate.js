// Small fun effects, drawn by us (#73). Nothing moves if the user asked their device for less motion.
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const COLORS = ['#7b4ae2', '#f06a9a', '#ff8a3d', '#ffc23d', '#22b8b0', '#5b7cf0']

// A short vibration for a few moments (#184): step done / song learned ('step'), quiz right / wrong, big moments ('day').
// Android: navigator.vibrate. iPhone Safari has no vibrate() – but on iOS 18+ tapping a "switch" checkbox gives
// a light tap, so we tap a hidden one (taps only, no patterns). Older iPhones / computers: nothing happens.
const BUZZ = { step: 30, right: 40, wrong: [60, 60, 60], day: [80, 60, 80, 60, 160] }
const TAPS = { step: 1, right: 1, wrong: 2, day: 3 }
export function buzz(kind) {
  try {
    if (navigator.vibrate) return void navigator.vibrate(BUZZ[kind])
    if (!/iP(hone|ad|od)/.test(navigator.userAgent)) return
    iosTap() // the 1st tap right away, inside the user's tap – iOS ignores it from a timer (Sheer's phone test)
    for (let i = 1; i < TAPS[kind]; i++) setTimeout(iosTap, i * 130)
  } catch {
    // vibration is a bonus – never break the app for it
  }
}
function iosTap() {
  const label = document.createElement('label')
  label.ariaHidden = 'true'
  // (#203) in the page but out of sight (not display:none / not in <head>) – some iPhones skip the tap of a hidden switch
  label.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;pointer-events:none'
  const input = document.createElement('input')
  input.type = 'checkbox'
  input.setAttribute('switch', '')
  input.tabIndex = -1
  label.append(input)
  document.body.append(label)
  label.click()
  label.remove()
}

// Confetti made of paper pieces and little guitar picks.
export function confetti(amount = 110) {
  buzz('day') // every confetti is a big moment: all steps done, the day, a perfect quiz round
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

// You learned a song: a thin gold circle and a check are drawn, two quiet rings spread like a string's vibration (#91).
export function learned(x = window.innerWidth / 2, y = window.innerHeight / 2) {
  buzz('step')
  if (calm()) return
  const el = document.createElement('div')
  el.className = 'fx-learned'
  el.style.left = Math.min(Math.max(x, 70), window.innerWidth - 70) + 'px' // never outside the screen
  el.style.top = Math.max(y, 70) + 'px'
  el.innerHTML = `<svg viewBox="-70 -70 140 140" width="140" height="140" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle class="fx-ring" r="28" stroke="#d9b565" stroke-width="1.500"/><circle class="fx-ring fx-ring2" r="28" stroke="#d9b565" stroke-width="1.500"/><g class="fx-badge"><circle r="27" fill="#1d1a33"/><circle class="fx-circle" r="27" stroke="#e9cf95" stroke-width="2.500" transform="rotate(-90)"/><path class="fx-check" d="M-10 1l7 7 13-15" stroke="#e9cf95" stroke-width="3.500"/></g></svg>`
  document.body.append(el)
  setTimeout(() => el.remove(), 1300)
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
