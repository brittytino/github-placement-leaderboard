import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { colorOf } from '@/cli/shared.mjs'

export interface Entry {
  slug: string; max: number; points: number; passed: number; total: number
  language: string | null; submittedAt: string | null
  late: boolean; solved: boolean; firstSolve: boolean
}
export interface Participant {
  rank: number; login: string; name: string; bio: string; team: string | null; demo: boolean
  points: number; solved: number; entries: Entry[]
  badges: { id: string; name: string; hint: string }[]
}
export interface Challenge {
  slug: string; number: number; title: string; summary: string; body: string
  difficulty: 'easy' | 'medium' | 'hard'; points: number; tags: string[]
  opens: string | null; due: string | null; requires: string[]
  tests: Test[]
}
export interface Test { name: string; input: string; expected: string }
export interface Team { id: string; name: string; rank: number; members: string[]; points: number; average: number }
interface Site {
  config: { title: string; tagline: string; accent: string; scoring: { latePenalty: number; firstSolveBonus: number } }
  repo: { slug: string; url: string; branch: string }
  challenges: Challenge[]; participants: Participant[]; teams: Team[]
}

export const site: Site = JSON.parse(readFileSync(join(process.cwd(), '.ck/site.json'), 'utf8'))
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
export const siteUrl = (process.env.SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')).replace(/\/$/, '')

export const teamName = (id: string | null) => site.teams.find(t => t.id === id)?.name ?? null
export const codeUrl = (login: string, slug: string) => `${site.repo.url}/tree/${site.repo.branch}/submissions/${login}/${slug}`
export const pad = (n: number) => String(n).padStart(2, '0')
export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export const colorFor = (slug: string) => colorOf(Math.max(0, site.challenges.findIndex(c => c.slug === slug)))
/** What client components need to know about a challenge, without the full task and tests. */
export interface Brief { slug: string; number: number; title: string; summary: string; difficulty: string; points: number; color: string; solvedBy: number; opens: string | null; due: string | null; playable: boolean }
export const briefs: Brief[] = site.challenges.map(c => ({
  slug: c.slug, number: c.number, title: c.title, summary: c.summary, difficulty: c.difficulty, points: c.points, opens: c.opens, due: c.due,
  color: colorFor(c.slug), playable: c.tests.length > 0,
  solvedBy: site.participants.filter(p => p.entries.some(e => e.slug === c.slug && e.solved)).length,
}))
/** First file of a challenge's starter folder, for the in-browser editor. */
export function starterFile(slug: string, file: string) {
  try { return readFileSync(join(process.cwd(), 'challenges', slug, 'starter', file), 'utf8') } catch { return '' }
}
