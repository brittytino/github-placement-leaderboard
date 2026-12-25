'use client'
import Link from 'next/link'
import { useState } from 'react'
import type { Challenge, Entry, Participant } from '@/lib/site'
import Avatar from './Avatar'

const describe = (e: Entry | undefined) => {
  if (!e) return 'not submitted'
  const tests = e.total ? `, ${e.passed} of ${e.total} tests` : ''
  return `${e.solved ? 'solved' : 'partly solved'}${tests}, ${e.points} points${e.firstSolve ? ', first to solve' : ''}${e.late ? ', late' : ''}`
}

type Column = Pick<Challenge, 'slug' | 'number' | 'title'>
export default function Board({ people, challenges, teams }: { people: Participant[]; challenges: Column[]; teams: { id: string; name: string }[] }) {
  const [query, setQuery] = useState('')
  const [team, setTeam] = useState('')
  const q = query.trim().toLowerCase()
  const shown = people.filter(p => (!team || p.team === team) && (!q || p.name.toLowerCase().includes(q) || p.login.includes(q)))
  return (
    <>
      <div className="filters">
        <label>Find someone<input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Name or username" /></label>
        {teams.length > 0 && (
          <label>Team<select value={team} onChange={e => setTeam(e.target.value)}>
            <option value="">All teams</option>
            {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select></label>
        )}
        <ul className="legend">
          <li><i className="cell full" />Solved</li><li><i className="cell first" />First to solve</li><li><i className="cell part" />Partly solved</li><li><i className="cell" />Not yet</li>
        </ul>
      </div>
      <div className="table-scroll" tabIndex={0} role="region" aria-label="Leaderboard">
        <table className="board">
          <thead><tr>
            <th scope="col">Rank</th><th scope="col">Participant</th><th scope="col" className="num">Points</th>
            {challenges.map(c => <th scope="col" className="mark" key={c.slug}><Link href={`/challenges/${c.slug}`} title={c.title} aria-label={c.title}>{String(c.number).padStart(2, '0')}</Link></th>)}
          </tr></thead>
          <tbody>
            {shown.map(p => (
              <tr key={p.login}>
                <td className="rank">{p.rank}</td>
                <td><Link className="person" href={`/participants/${p.login}`}><Avatar person={p} /><span><b>{p.name}</b><small>{p.login}</small></span></Link></td>
                <td className="num points">{p.points}</td>
                {challenges.map(c => {
                  const e = p.entries.find(x => x.slug === c.slug)
                  const kind = !e || (!e.solved && !e.points) ? '' : e.firstSolve ? 'first' : e.solved ? 'full' : 'part'
                  return <td key={c.slug} className="mark"><i className={`cell ${kind}`} role="img" aria-label={`${c.title}: ${describe(e)}`} title={`${c.title}: ${describe(e)}`} /></td>
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="empty">{people.length ? 'No one matches that search.' : 'No one has joined yet. The first merged pull request takes the top spot.'}</p>}
      </div>
    </>
  )
}
