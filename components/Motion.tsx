'use client'
import { MotionConfig, animate, useInView, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'

export function MotionRoot({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 420, damping: 34 }}>{children}</MotionConfig>
}

/** Rolls to a new value. The real number is in the HTML, so it reads correctly before any script runs. */
export function Count({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const from = useRef(0)
  const seen = useInView(ref, { once: true })
  const calm = useReducedMotion()
  useEffect(() => {
    const el = ref.current
    if (!el || !seen) return
    if (calm) { el.textContent = String(value); return }
    const controls = animate(from.current, value, { duration: 0.7, ease: [0.16, 1, 0.3, 1], onUpdate: v => { from.current = v; el.textContent = String(Math.round(v)) } })
    return () => controls.stop()
  }, [value, seen, calm])
  return <span ref={ref} className="count">{value}</span>
}
