import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Avatar from '@/components/Avatar'
import Copy from '@/components/Copy'
import { basePath, codeUrl, colorFor, formatDate, site, siteUrl, teamName } from '@/lib/site'

type Props = { params: Promise<{ login: string }> }
export const dynamicParams = false
// Static export needs at least one path, even before anyone has joined.
export const generateStaticParams = () => (site.participants.length ? site.participants.map(({ login }) => ({ login })) : [{ login: '_' }])

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { login } = await params
  return { title: site.participants.find(p => p.login === login)?.name }
}

export default async function ParticipantPage({ params }: Props) {
  const { login } = await params
  const p = site.participants.find(x => x.login === login)
  if (!p) notFound()
  const team = teamName(p.team)
  return (
    <div className="wrap page">
      <p className="crumb"><Link href="/leaderboard">Leaderboard</Link></p>
      <div className="profile">
        <Avatar person={p} size={112} />
        <div>
          <h1>{p.name}</h1>
          <p>{p.demo ? p.login : <a href={`https://github.com/${p.login}`}>{p.login}</a>}{team && <>, <Link href="/teams">{team}</Link></>}</p>
          {p.bio && <p className="bio">{p.bio}</p>}
        </div>
        <dl className="totals">
          <div><dt>Rank</dt><dd>{p.rank}</dd></div>
          <div><dt>Points</dt><dd>{p.points}</dd></div>
          <div><dt>Solved</dt><dd>{p.solved}/{site.challenges.length}</dd></div>
        </dl>
      </div>
      {p.points > 0 && <div className="track tall">{p.entries.filter(e => e.points > 0).map(e => <Link key={e.slug} href={`/challenges/${e.slug}`} className={e.solved ? '' : 'part'} title={`${site.challenges.find(c => c.slug === e.slug)?.title}: ${e.points} points`} aria-label={site.challenges.find(c => c.slug === e.slug)?.title} style={{ '--c': colorFor(e.slug), flexGrow: e.points } as React.CSSProperties} />)}</div>}
      {p.badges.length > 0 && <ul className="badges">{p.badges.map(b => <li key={b.id}><b>{b.name}</b><small>{b.hint}</small></li>)}</ul>}
      <div className="split">
        <section>
          <h2>Submissions</h2>
          {p.entries.length ? (
            <ul className="entries">
              {p.entries.map(e => (
                <li key={e.slug} className="striped" style={{ '--c': colorFor(e.slug) } as React.CSSProperties}>
                  <span><Link href={`/challenges/${e.slug}`}><b>{site.challenges.find(c => c.slug === e.slug)?.title}</b></Link><small>{[e.language, e.total ? `${e.passed} of ${e.total} tests` : null, e.submittedAt && formatDate(e.submittedAt), e.late && 'late', e.firstSolve && 'first to solve'].filter(Boolean).join(', ')}</small></span>
                  <a href={codeUrl(p.login, e.slug)} aria-label={`View code for ${e.slug}`}>View code</a>
                  <b className="num">{e.points}</b>
                </li>
              ))}
            </ul>
          ) : <p className="empty">Nothing submitted yet.</p>}
        </section>
        <aside>
          <h2>Share</h2>
          <img className="card-image" src={`${basePath}/cards/${p.login}.svg`} width="420" height="140" alt={`${p.name} is ranked ${p.rank} with ${p.points} points`} />
          <p className="help">Add this card to your GitHub profile. It updates by itself.</p>
          <Copy text={`[![${site.config.title}](${siteUrl}/cards/${p.login}.svg)](${siteUrl}/participants/${p.login}/)`} />
        </aside>
      </div>
    </div>
  )
}
