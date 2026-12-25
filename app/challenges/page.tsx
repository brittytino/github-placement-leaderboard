import type { Metadata } from 'next'
import Cards from '@/components/Cards'
import { briefs } from '@/lib/site'

export const metadata: Metadata = { title: 'Challenges' }

export default function Challenges() {
  return <div className="wrap page"><h1>Challenges</h1><Cards list={briefs} filter /></div>
}
