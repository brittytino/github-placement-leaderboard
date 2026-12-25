import Link from 'next/link'
import Avatar from '@/components/Avatar'
import ChallengeList from '@/components/ChallengeList'
import { codeUrl, formatDate, site } from '@/lib/site'

export default function Home() {
  const { config, participants, challenges } = site
  const recent = participants
    .flatMap(p => p.entries.filter(e => e.submittedAt && e.points > 0).map(e => ({ p, e })))
    .sort((a, b) => Date.parse(b.e.submittedAt!) - Date.parse(a.e.submittedAt!)).slice(0, 6)
  const demo = participants.length > 0 && participants.every(p => p.demo)
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div>
            <h1>{config.title}</h1>
            <p className="lead">{config.tagline}</p>
            <div className="actions"><Link className="button accent" href="/join">Join the challenge</Link><Link className="button quiet" href="/challenges">See the challenges</Link></div>
          </div>
          <div className="scoreboard">
            <div className="scoreboard-head"><h2>Top five</h2><Link href="/leaderboard">Full leaderboard</Link></div>
            {participants.length ? (
              <ol>
                {participants.slice(0, 5).map(p => (
                  <li key={p.login}>
                    <span className="rank">{p.rank}</span>
                    <Link href={`/participants/${p.login}`}>{p.name}</Link>
                    <span className="score">{p.points}</span>
                  </li>
                ))}
              </ol>
            ) : <p className="empty">No one is on the board yet. The first merged pull request takes the top spot.</p>}
          </div>
        </div>
      </section>
      {demo && <p className="wrap notice">This is a demo with made-up participants. <a href={`${site.repo.url}#start-your-own`}>Start your own challenge</a></p>}
      <section className="wrap home-grid">
        <div>
          <h2>Challenges</h2>
          <ChallengeList />
        </div>
        <div>
          <h2>Just merged</h2>
          {recent.length ? (
            <ul className="recent">
              {recent.map(({ p, e }) => (
                <li key={p.login + e.slug}>
                  <Avatar person={p} size={36} />
                  <p><Link href={`/participants/${p.login}`}>{p.name}</Link> {e.solved ? 'solved' : 'scored on'} <a href={codeUrl(p.login, e.slug)}>{challenges.find(c => c.slug === e.slug)?.title}</a><small>{formatDate(e.submittedAt!)}{e.language && ` in ${e.language}`}</small></p>
                  <b>+{e.points}</b>
                </li>
              ))}
            </ul>
          ) : <p className="empty">Merged submissions show up here.</p>}
        </div>
      </section>
    </>
  )
}
