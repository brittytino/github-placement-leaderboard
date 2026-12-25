import type { Metadata } from 'next'
import Link from 'next/link'
import Avatar from '@/components/Avatar'
import { site } from '@/lib/site'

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
              <span className="rank">{t.rank}</span>
              <div>
                <h2>{t.name}</h2>
                <ul className="members">
                  {t.members.map(login => {
                    const p = site.participants.find(x => x.login === login)!
                    return <li key={login}><Link className="person" href={`/participants/${login}`}><Avatar person={p} size={28} /><span>{p.name}</span></Link></li>
                  })}
                  {!t.members.length && <li className="help">No members yet</li>}
                </ul>
              </div>
              <p className="worth"><b>{t.average}</b> average<small>{t.points} in total</small></p>
            </li>
          ))}
        </ol>
      ) : <p className="empty">This challenge has no teams.</p>}
    </div>
  )
}
