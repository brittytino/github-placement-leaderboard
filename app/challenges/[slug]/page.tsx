import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import Avatar from '@/components/Avatar'
import Copy from '@/components/Copy'
import Schedule from '@/components/Schedule'
import { codeUrl, pad, site } from '@/lib/site'

type Props = { params: Promise<{ slug: string }> }
export const dynamicParams = false
// Static export needs at least one path, even before any challenge exists.
export const generateStaticParams = () => (site.challenges.length ? site.challenges.map(({ slug }) => ({ slug })) : [{ slug: '_' }])

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const c = site.challenges.find(x => x.slug === slug)
  return { title: c?.title, description: c?.summary }
}

export default async function ChallengePage({ params }: Props) {
  const { slug } = await params
  const c = site.challenges.find(x => x.slug === slug)
  if (!c) notFound()
  const entries = site.participants.flatMap(p => p.entries.filter(e => e.slug === slug).map(e => ({ p, e })))
    .sort((a, b) => Number(b.e.solved) - Number(a.e.solved) || (Date.parse(a.e.submittedAt ?? '') || 0) - (Date.parse(b.e.submittedAt ?? '') || 0))
  return (
    <div className="wrap page">
      <p className="crumb"><Link href="/challenges">Challenges</Link></p>
      <h1><span className="number">{pad(c.number)}</span> {c.title}</h1>
      <div className="split">
        <article className="prose"><Markdown remarkPlugins={[remarkGfm]}>{c.body}</Markdown></article>
        <aside>
          <dl className="spec">
            <div><dt>Points</dt><dd>{c.points}</dd></div>
            <div><dt>Difficulty</dt><dd className="cap">{c.difficulty}</dd></div>
            <div><dt>Checked by</dt><dd>{c.testCount ? `${c.testCount} tests` : 'Required files'}</dd></div>
            <div><dt>When</dt><dd><Schedule opens={c.opens} due={c.due} /></dd></div>
            {c.tags.length > 0 && <div><dt>Topics</dt><dd>{c.tags.join(', ')}</dd></div>}
          </dl>
          <h2>Start</h2>
          <Copy text={`node ck.mjs start your-username ${c.slug}${c.testCount ? ' --lang py' : ''}`} />
          <p className="help">New here? <Link href="/join">Join first</Link>.</p>
        </aside>
      </div>
      <section>
        <h2>Submissions</h2>
        {entries.length ? (
          <ul className="entries">
            {entries.map(({ p, e }) => (
              <li key={p.login}>
                <Link className="person" href={`/participants/${p.login}`}><Avatar person={p} /><span><b>{p.name}</b><small>{[e.language, e.total ? `${e.passed} of ${e.total} tests` : null, e.firstSolve && 'first to solve', e.late && 'late'].filter(Boolean).join(', ') || (e.solved ? 'accepted' : 'incomplete')}</small></span></Link>
                <a href={codeUrl(p.login, c.slug)} aria-label={`View ${p.name}’s code`}>View code</a>
                <b className="num">{e.points}</b>
              </li>
            ))}
          </ul>
        ) : <p className="empty">No submissions yet.</p>}
      </section>
    </div>
  )
}
