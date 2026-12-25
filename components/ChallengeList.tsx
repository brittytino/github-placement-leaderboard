import Link from 'next/link'
import { pad, site } from '@/lib/site'
import Schedule from './Schedule'

export default function ChallengeList() {
  if (!site.challenges.length) return <p className="empty">Challenges have not been added yet.</p>
  return (
    <ol className="challenge-list">
      {site.challenges.map(c => {
        const solved = site.participants.filter(p => p.entries.some(e => e.slug === c.slug && e.solved)).length
        return (
          <li key={c.slug}>
            <span className="number">{pad(c.number)}</span>
            <div className="what">
              <h3><Link href={`/challenges/${c.slug}`}>{c.title}</Link></h3>
              <p>{c.summary}</p>
            </div>
            <div className="facts"><span className={`level ${c.difficulty}`}>{c.difficulty}</span><Schedule opens={c.opens} due={c.due} /><span>{solved} solved</span></div>
            <span className="worth"><b>{c.points}</b> pts</span>
          </li>
        )
      })}
    </ol>
  )
}
