import Link from 'next/link'
import Avatar from '@/components/Avatar'
import Cards from '@/components/Cards'
import Playground from '@/components/Playground'
import Towers from '@/components/Towers'
import { briefs, codeUrl, colorFor, formatDate, site } from '@/lib/site'

const { config, participants, challenges, repo } = site
const title = (slug: string) => challenges.find(c => c.slug === slug)?.title ?? slug

// Blocks fall in the order they were merged.
const order = new Map(participants.slice(0, 8)
  .flatMap(p => p.entries.filter(e => e.points > 0).map(e => ({ key: `${p.login}/${e.slug}`, at: e.submittedAt ? Date.parse(e.submittedAt) : 0 })))
  .sort((a, b) => a.at - b.at).map(({ key }, i) => [key, i]))
const towers = participants.length
  ? participants.slice(0, 8).map(p => ({
      name: p.name, href: `/participants/${p.login}`, points: p.points,
      blocks: p.entries.filter(e => e.points > 0)
        .map(e => ({ color: colorFor(e.slug), points: e.points, order: order.get(`${p.login}/${e.slug}`)!, label: `${title(e.slug)}, ${e.points} points`, href: `/challenges/${e.slug}` }))
        .sort((a, b) => a.order - b.order),
    }))
  : [{ name: 'Your tower', href: '/join', points: null, blocks: briefs.map((c, i) => ({ color: c.color, points: c.points, order: i, label: `${c.title}, ${c.points} points`, href: `/challenges/${c.slug}` })) }]

export default function Home() {
  const first = challenges.find(c => c.tests.length)
  const recent = participants.flatMap(p => p.entries.filter(e => e.submittedAt && e.points > 0).map(e => ({ p, e })))
    .sort((a, b) => Date.parse(b.e.submittedAt!) - Date.parse(a.e.submittedAt!)).slice(0, 8)
  const demo = participants.length > 0 && participants.every(p => p.demo)
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1 style={{ '--longest': Math.max(...config.title.split(/\s+/).map(w => w.length)) } as React.CSSProperties}>{config.title}</h1>
          <p>{config.tagline}</p>
          <div className="actions"><Link className="button big" href={first ? `/challenges/${first.slug}` : '/challenges'}>Start solving</Link><Link className="button big plain" href="/leaderboard">See the race</Link></div>
        </div>
        <Towers towers={towers} />
      </section>
      {demo && <p className="wrap notice">These players are made up. <a href={`${repo.url}#start-your-own`}>Run this for your own group</a></p>}

      {first && (
        <section className="wrap band">
          <div className="band-head"><h2>Try one right now</h2><p><b>{first.title}.</b> {first.summary} Pass every test to win {first.points} points.</p></div>
          <Playground target={{ slug: first.slug, title: first.title, points: first.points, color: colorFor(first.slug) }} tests={first.tests} repo={repo}
            taken={participants.filter(p => p.entries.some(e => e.slug === first.slug)).map(p => p.login)} />
        </section>
      )}

      <section className="wrap band">
        <div className="band-head"><h2>Pick your next block</h2><Link className="more" href="/challenges">All {challenges.length} challenges</Link></div>
        <Cards list={briefs.slice(first ? 2 : 0, 8)} />
      </section>

      {recent.length > 0 && (
        <section className="wrap band">
          <div className="band-head"><h2>Just landed</h2><Link className="more" href="/leaderboard">Replay the race</Link></div>
          <ul className="landed">
            {recent.map(({ p, e }) => (
              <li key={p.login + e.slug} style={{ '--c': colorFor(e.slug) } as React.CSSProperties}>
                <Avatar person={p} size={44} />
                <p><Link href={`/participants/${p.login}`}>{p.name}</Link> {e.solved ? 'solved' : 'scored on'} <Link href={`/challenges/${e.slug}`}>{title(e.slug)}</Link><small>{formatDate(e.submittedAt!)}{e.language && <>, <a href={codeUrl(p.login, e.slug)}>{e.language} code</a></>}</small></p>
                <b>+{e.points}</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="finale">
        <h2>Your tower starts with one block.</h2>
        <Link className="button big" href="/join">Join the challenge</Link>
      </section>
    </>
  )
}
