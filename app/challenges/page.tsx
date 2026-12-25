import type { Metadata } from 'next'
import ChallengeList from '@/components/ChallengeList'

export const metadata: Metadata = { title: 'Challenges' }

export default function Challenges() {
  return <div className="wrap page"><h1>Challenges</h1><ChallengeList /></div>
}
