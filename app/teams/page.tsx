import type { Metadata } from 'next'
import Link from 'next/link'
import Avatar from '@/components/Avatar'
import { Count } from '@/components/Motion'
import { colorFor, site } from '@/lib/site'

export const metadata: Metadata = { title: 'Teams' }

export default function Teams() {
  return (
    <div className="wrap page">
      <h1>Teams</h1>
      <p className="lead">Ranked by average points per member, so small teams compete fairly with large ones.</p>
      {site.teams.length ? (
        <ol className="teams">
          {site.teams.map(t => (
            <li key={t.id}>
              <span className="place">{t.rank}</span>
              <div>
                <h2>{t.name}</h2>
                <div className="track" aria-hidden="true">{site.challenges.map(c => { const sum = site.participants.filter(p => p.team === t.id).reduce((n, p) => n + (p.entries.find(e => e.slug === c.slug)?.points ?? 0), 0); return sum > 0 && <i key={c.slug} title={c.title} style={{ '--c': colorFor(c.slug), width: `${(sum / Math.max(1, t.members.length) / Math.max(1, site.teams[0].average)) * 100}%` } as React.CSSProperties} /> })}</div>
                <ul className="members">
                  {t.members.map(login => {
                    const p = site.participants.find(x => x.login === login)!
                    return <li key={login}><Link className="person" href={`/participants/${login}`}><Avatar person={p} size={28} /><span>{p.name}</span></Link></li>
                  })}
                  {!t.members.length && <li className="help">No members yet</li>}
                </ul>
              </div>
              <p className="worth"><b><Count value={Math.round(t.average)} /></b> average<small>{t.points} in total</small></p>
            </li>
          ))}
        </ol>
      ) : <p className="empty">This challenge has no teams.</p>}
    </div>
  )
}
