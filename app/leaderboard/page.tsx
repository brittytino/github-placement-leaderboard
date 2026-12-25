import type { Metadata } from 'next'
import Race from '@/components/Race'
import { briefs, site } from '@/lib/site'

export const metadata: Metadata = { title: 'Leaderboard' }

export default function Leaderboard() {
  const { latePenalty, firstSolveBonus } = site.config.scoring
  return (
    <div className="wrap page">
      <h1>Leaderboard</h1>
      <Race people={site.participants} challenges={briefs} teams={site.teams.map(({ id, name }) => ({ id, name }))} />
      <section className="prose">
        <h2>How points work</h2>
        <ul>
          <li>You earn a share of a challenge’s points equal to the share of tests you pass. Striped blocks are partly solved.</li>
          {firstSolveBonus > 0 && <li>The first person to fully solve a challenge gets {firstSolveBonus} extra points.</li>}
          {latePenalty > 0 && <li>{latePenalty === 1 ? 'Submissions after the due date score nothing.' : `Submissions after the due date lose ${Math.round(latePenalty * 100)}% of their points.`}</li>}
          <li>On equal points, whoever got there first ranks higher.</li>
        </ul>
      </section>
    </div>
  )
}
