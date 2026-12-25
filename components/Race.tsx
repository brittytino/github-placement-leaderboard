'use client'
import Link from 'next/link'
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import type { Brief, Participant } from '@/lib/site'
import Avatar from './Avatar'
import { Count } from './Motion'

const day = (iso: string) => new Date(iso).toLocaleDateString('en', { day: 'numeric', month: 'short', timeZone: 'UTC' })

export default function Race({ people, challenges, teams }: { people: Participant[]; challenges: Brief[]; teams: { id: string; name: string }[] }) {
  const events = useMemo(() => people
    .flatMap(p => p.entries.filter(e => e.points > 0).map(e => ({ login: p.login, name: p.name, slug: e.slug, at: e.submittedAt })))
    .sort((a, b) => (a.at ? Date.parse(a.at) : 0) - (b.at ? Date.parse(b.at) : 0)), [people])
  const [step, setStep] = useState(events.length)
  const [playing, setPlaying] = useState(false)
  const [query, setQuery] = useState('')
  const [team, setTeam] = useState('')
  const [focus, setFocus] = useState('')

  useEffect(() => {
    if (!playing) return
    if (step >= events.length) { setPlaying(false); return }
    const timer = setTimeout(() => setStep(s => s + 1), Math.max(60, Math.min(320, 14000 / events.length)))
    return () => clearTimeout(timer)
  }, [playing, step, events.length])

  const board = useMemo(() => {
    const landed = new Map<string, number>()
    events.slice(0, step).forEach((e, i) => landed.set(`${e.login}/${e.slug}`, i))
    return people.map(p => {
      const entries = p.entries.filter(e => landed.has(`${p.login}/${e.slug}`))
      return { p, entries, points: entries.reduce((s, e) => s + e.points, 0), last: Math.max(-1, ...entries.map(e => landed.get(`${p.login}/${e.slug}`)!)) }
    }).sort((a, b) => step === events.length ? a.p.rank - b.p.rank : b.points - a.points || a.last - b.last || a.p.rank - b.p.rank).map((row, i) => ({ ...row, rank: i + 1 }))
  }, [events, people, step])

  const q = query.trim().toLowerCase()
  const shown = board.filter(({ p }) => (!team || p.team === team) && (!q || p.name.toLowerCase().includes(q) || p.login.includes(q)))
  const max = Math.max(1, ...people.map(p => p.points))
  const now = events[step - 1]
  const color = (slug: string) => challenges.find(c => c.slug === slug)?.color
  const play = () => { if (playing) { setPlaying(false); return } if (step >= events.length) setStep(0); setPlaying(true) }

  if (!people.length) return <p className="empty">No one has joined yet. The first merged pull request takes the top spot.</p>
  return (
    <>
      {events.length > 1 && (
        <div className="replay-bar">
          <button type="button" className="play-button" onClick={play} aria-label={playing ? 'Pause' : 'Replay the race'}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">{playing ? <path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" /> : <path d="M7 4.5v15l12.5-7.5z" fill="currentColor" />}</svg>
          </button>
          <div className="scrub">
            <p>{step >= events.length ? <><b>Replay the race</b> from the first merge to now</> : now ? <><b>{now.at && day(now.at)}</b> {now.name} lands {challenges.find(c => c.slug === now.slug)?.title}</> : <b>Everyone starts at zero</b>}</p>
            <input type="range" min={0} max={events.length} value={step} onChange={e => { setPlaying(false); setStep(Number(e.target.value)) }} aria-label="Point in time" aria-valuetext={now ? `${now.at ? day(now.at) : ''}, ${now.name} submits` : 'Start'} style={{ '--at': `${(step / events.length) * 100}%` } as React.CSSProperties} />
          </div>
        </div>
      )}
      <div className="filters">
        <label>Find someone<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Name or username" /></label>
        {teams.length > 0 && <label>Team<select value={team} onChange={e => setTeam(e.target.value)}><option value="">All teams</option>{teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
      </div>
      <div className="keys" role="group" aria-label="Highlight a challenge">
        {challenges.map(c => <button key={c.slug} type="button" aria-pressed={focus === c.slug} onClick={() => setFocus(f => (f === c.slug ? '' : c.slug))}><i style={{ background: c.color }} />{c.title}</button>)}
      </div>
      <ol className="race">
        {shown.map(({ p, entries, points, rank }) => (
          <motion.li key={p.login} layout="position" className={rank === 1 && points > 0 ? 'lead-row' : ''}>
            <span className="place">{rank}</span>
            <Link className="person" href={`/participants/${p.login}`}><Avatar person={p} size={44} /><span><b>{p.name}</b><small>{entries.filter(e => e.solved).length} solved</small></span></Link>
            <span className="track">
              {entries.map(e => {
                const title = `${challenges.find(c => c.slug === e.slug)?.title}: ${e.points} points${e.total ? `, ${e.passed} of ${e.total} tests` : ''}${e.firstSolve ? ', first to solve' : ''}${e.late ? ', late' : ''}`
                return (
                  <motion.i key={e.slug} role="img" aria-label={title} title={title} className={`${e.solved ? '' : 'part'} ${focus && focus !== e.slug ? 'dim' : ''}`}
                    initial={{ scaleY: 0, y: -30 }} animate={{ scaleY: 1, y: 0 }} style={{ '--c': color(e.slug), width: `${(e.points / max) * 100}%` } as React.CSSProperties}>{e.firstSolve && <span>1st</span>}</motion.i>
                )
              })}
            </span>
            <span className="total"><Count value={points} /></span>
          </motion.li>
        ))}
      </ol>
      {!shown.length && <p className="empty">No one matches that search.</p>}
    </>
  )
}
