import { PALETTE } from '@/cli/shared.mjs'

/** A burst of blocks from an element. */
export function burst(from: Element) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const canvas = document.createElement('canvas')
  const ratio = Math.min(devicePixelRatio, 2)
  canvas.width = innerWidth * ratio
  canvas.height = innerHeight * ratio
  canvas.className = 'confetti'
  document.body.append(canvas)
  const g = canvas.getContext('2d')!
  g.scale(ratio, ratio)
  const box = from.getBoundingClientRect()
  const bits = Array.from({ length: 130 }, (_, i) => {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2
    const speed = 500 + Math.random() * 900
    return { x: box.left + Math.random() * box.width, y: box.top + 10, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, size: 7 + Math.random() * 11, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 14, color: PALETTE[i % PALETTE.length] }
  })
  let last = performance.now()
  const stop = last + 2600
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.033)
    last = now
    g.clearRect(0, 0, innerWidth, innerHeight)
    g.globalAlpha = Math.min(1, (stop - now) / 500)
    for (const b of bits) {
      b.vy += 1900 * dt
      b.vx *= 1 - 1.4 * dt
      b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt
      g.save(); g.translate(b.x, b.y); g.rotate(b.turn); g.fillStyle = b.color
      g.beginPath(); g.roundRect(-b.size / 2, -b.size / 2, b.size, b.size * Math.abs(Math.cos(b.turn * 1.3)) + 1, 2); g.fill(); g.restore()
    }
    if (now < stop) requestAnimationFrame(frame)
    else canvas.remove()
  }
  requestAnimationFrame(frame)
}
