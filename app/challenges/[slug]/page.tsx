import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import Avatar from '@/components/Avatar'
import Composer from '@/components/Composer'
import Copy from '@/components/Copy'
import Glyph from '@/components/Glyph'
import Playground from '@/components/Playground'
import Schedule from '@/components/Schedule'
import { codeUrl, colorFor, site, starterFile } from '@/lib/site'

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
  const target = { slug, title: c.title, points: c.points, color: colorFor(slug) }
  const taken = entries.map(({ p }) => p.login)
  const at = site.challenges.indexOf(c)
  const next = site.challenges[at + 1]
  return (
    <div style={{ '--c': target.color } as React.CSSProperties}>
      <header className="stage">
        <div className="wrap">
          <div>
            <Link href="/challenges">All challenges</Link>
            <h1>{c.title}</h1>
            <p>{c.summary}</p>
            <ul className="facts"><li>{c.points} points</li><li className="cap">{c.difficulty}</li><li><Schedule opens={c.opens} due={c.due} /></li>{c.tags.map(t => <li key={t}>{t}</li>)}</ul>
          </div>
          <Glyph seed={slug} />
        </div>
      </header>
      <div className="wide workspace">
        <article className="prose"><Markdown remarkPlugins={[remarkGfm]}>{c.body}</Markdown></article>
        <div className="bench">
          {c.tests.length ? <Playground target={target} tests={c.tests} repo={site.repo} taken={taken} starters={{ js: starterFile(slug, 'solution.js') || undefined, py: starterFile(slug, 'solution.py') || undefined }} />
            : c.requires.length === 1 ? <Composer target={target} file={c.requires[0]} starter={starterFile(slug, c.requires[0])} repo={site.repo} taken={taken} />
            : <div className="by-hand"><h2>Build this one on your computer</h2><p>It needs more than one file. Set up your folder, then open a pull request when you are done.</p><Copy text={`node ck.mjs start your-username ${slug}`} /><Link href="/join">Setup steps</Link></div>}
          {c.tests.length > 0 && <details className="other"><summary>Use another language</summary><p>The editor runs JavaScript and Python. On your computer you can also use TypeScript, Go, Rust, C, C++, Java, Ruby, PHP and Bash. See the <Link href="/join">setup steps</Link>.</p><Copy text={`node ck.mjs start your-username ${slug} --lang go`} /></details>}
        </div>
      </div>
      <section className="wrap solved-by">
        <h2>{entries.length ? 'Who has tried it' : 'No one has tried this yet'}</h2>
        {entries.length > 0 && <details><summary>Show solutions, with spoilers</summary>
          <ul className="entries">
            {entries.map(({ p, e }) => (
              <li key={p.login}>
                <Link className="person" href={`/participants/${p.login}`}><Avatar person={p} size={40} /><span><b>{p.name}</b><small>{[e.language, e.total ? `${e.passed} of ${e.total} tests` : null, e.firstSolve && 'first to solve', e.late && 'late'].filter(Boolean).join(', ') || (e.solved ? 'accepted' : 'incomplete')}</small></span></Link>
                <a href={codeUrl(p.login, slug)} aria-label={`View ${p.name}’s code`}>View code</a>
                <b className="num">{e.points}</b>
              </li>
            ))}
          </ul></details>}
      </section>
      {next && <Link className="next" href={`/challenges/${next.slug}`} style={{ '--c': colorFor(next.slug) } as React.CSSProperties}><span className="wrap"><span>Next up</span><strong>{next.title}</strong><Glyph seed={next.slug} /></span></Link>}
    </div>
  )
}
