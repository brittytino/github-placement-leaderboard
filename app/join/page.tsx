import type { Metadata } from 'next'
import JoinGuide from '@/components/JoinGuide'
import { site } from '@/lib/site'

export const metadata: Metadata = { title: 'Join' }

export default function Join() {
  const first = site.challenges[0]
  return (
    <div className="wrap page narrow">
      <h1>Join the challenge</h1>
      <p className="lead">There is no account to create. Your work lives in a folder named after your GitHub username, and you submit it with a pull request.</p>
      <JoinGuide repo={site.repo} first={first ? { slug: first.slug, title: first.title } : null} teams={site.teams.map(({ id, name }) => ({ id, name }))} />
    </div>
  )
}
