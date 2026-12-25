/** A small mirrored block pattern, unique to each challenge, that ripples when its card is hovered. */
export default function Glyph({ seed }: { seed: string }) {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const on = (r: number, c: number) => {
    const n = Math.imul(h ^ (r * 7 + Math.min(c, 4 - c) * 31 + 1), 2654435761) >>> 0
    return n % 100 < 56
  }
  return (
    <svg className="glyph" viewBox="0 0 50 50" aria-hidden="true">
      {Array.from({ length: 25 }, (_, i) => {
        const r = Math.floor(i / 5), c = i % 5
        return <rect key={i} className={on(r, c) ? 'on' : ''} x={c * 10 + 0.6} y={r * 10 + 0.6} width="8.8" height="8.8" rx="2.2" style={{ '--d': `${(r + c) * 35}ms` } as React.CSSProperties} />
      })}
    </svg>
  )
}
