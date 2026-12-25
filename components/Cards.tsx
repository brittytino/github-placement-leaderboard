'use client'
import Link from 'next/link'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import type { Brief } from '@/lib/site'
import { useSolvedHere } from '@/lib/store'
import Glyph from './Glyph'
import Schedule from './Schedule'

const LEVELS = ['all', 'easy', 'medium', 'hard']

export default function Cards({ list, filter = false }: { list: Brief[]; filter?: boolean }) {
  const [level, setLevel] = useState('all')
  const solved = useSolvedHere()
  const shown = list.filter(c => level === 'all' || c.difficulty === level)
  if (!list.length) return <p className="empty">Challenges have not been added yet.</p>
  return (
    <>
      {filter && (
        <div className="card-tools">
          <div className="segmented" role="group" aria-label="Difficulty">
            {LEVELS.map(l => (
              <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(l)}>
                {level === l && <motion.span layoutId="level" layoutDependency={level} className="segment-bg" />}<span>{l}</span>
              </button>
            ))}
          </div>
          <p className="progress" aria-live="polite">
            <span className="progress-blocks" aria-hidden="true">{list.map(c => <i key={c.slug} style={solved.includes(c.slug) ? { background: c.color } : undefined} />)}</span>
            {solved.filter(s => list.some(c => c.slug === s)).length} of {list.length} solved by you
          </p>
        </div>
      )}
      <motion.ul className="cards" layout={filter}>
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.map(c => (
            <motion.li key={c.slug} layout={filter} initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}>
              <Link href={`/challenges/${c.slug}`} className="card" style={{ '--c': c.color } as React.CSSProperties}>
                <span className="card-top"><Glyph seed={c.slug} /><span className="card-points">{c.points}<small>points</small></span></span>
                <span className="card-body"><strong>{c.title}</strong><span>{c.summary}</span></span>
                <span className="card-foot"><span className="cap">{c.difficulty}</span><span>{solved.includes(c.slug) ? 'You solved this' : `${c.solvedBy} solved`}</span>{(c.opens || c.due) && <Schedule opens={c.opens} due={c.due} />}</span>
              </Link>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </>
  )
}
