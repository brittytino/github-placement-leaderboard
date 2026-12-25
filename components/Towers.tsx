'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { Block, Tower } from '@/lib/scene'

export default function Towers({ towers }: { towers: (Tower & { href: string; points: number | null })[] }) {
  const host = useRef<HTMLDivElement>(null)
  const labels = useRef<(HTMLAnchorElement | null)[]>([])
  const scene = useRef<{ replay(): void; dispose(): void } | null>(null)
  const [tip, setTip] = useState<{ block: Block; x: number; y: number } | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'flat'>('loading')
  const router = useRouter()

  useEffect(() => {
    let gone = false
    import('@/lib/scene').then(({ createScene }) => {
      if (gone || !host.current) return
      scene.current = createScene({
        host: host.current, labels: labels.current.filter(l => l !== null), towers,
        calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
        onHover: (block, x, y) => setTip(block && { block, x, y }),
        onPick: block => router.push(block.href),
      })
      setState('ready')
    }).catch(() => { if (!gone) setState('flat') }) // no WebGL: show plain bars instead
    return () => { gone = true; scene.current?.dispose(); scene.current = null }
  }, [towers, router])

  if (state === 'flat') {
    return (
      <div className="flat-towers">
        {towers.map(t => <Link key={t.name} href={t.href}><span className="stack">{t.blocks.map(b => <i key={b.order} style={{ background: b.color, flexGrow: b.points }} />)}</span>{t.name}</Link>)}
      </div>
    )
  }
  return (
    <div className="towers" ref={host} data-ready={state === 'ready'}>
      {towers.map((t, i) => (
        <Link key={t.name} href={t.href} className="tower-label" ref={el => { labels.current[i] = el }}><b>{t.name}</b>{t.points !== null && <span>{t.points}</span>}</Link>
      ))}
      {tip && <div className="tip" style={{ left: tip.x, top: tip.y }} aria-hidden="true"><i style={{ background: tip.block.color }} />{tip.block.label}</div>}
      <button type="button" className="replay" onClick={() => scene.current?.replay()}>Drop them again</button>
    </div>
  )
}
