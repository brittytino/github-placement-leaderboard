// Loading, scoring and paths. No dependencies, so participants can run the CLI without npm install.
import { execFileSync } from 'node:child_process'
import { existsSync, lstatSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

export const ROOT = resolve(import.meta.dirname, '..')
export const SLUG = /^\d{2,3}-[a-z0-9]+(-[a-z0-9]+)*$/
// GitHub logins, lowercased so that one person always maps to one folder.
export const LOGIN = /^[a-z0-9](?:[a-z0-9-]{0,38})$/
export const DIFFICULTIES = ['easy', 'medium', 'hard']

export const readJSON = path => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    throw new Error(`Cannot read ${path}: ${error.message}`)
  }
}

const folders = path =>
  existsSync(path)
    ? readdirSync(path).filter(name => !name.startsWith('.') && lstatSync(join(path, name)).isDirectory()).sort()
    : []

export function loadConfig(root = ROOT) {
  const raw = readJSON(join(root, 'challenge.config.json'))
  return {
    title: 'Coding challenge',
    tagline: '',
    repo: '',
    branch: 'main',
    accent: '#ffc52e',
    ...raw,
    scoring: { latePenalty: 0.5, firstSolveBonus: 0, ...raw.scoring },
    teams: raw.teams ?? [],
  }
}

export function loadChallenges(root = ROOT) {
  const base = join(root, 'challenges')
  return folders(base).map(slug => {
    const dir = join(base, slug)
    const meta = readJSON(join(dir, 'challenge.json'))
    const testsPath = join(dir, 'tests.json')
    return {
      summary: '',
      difficulty: 'easy',
      points: 10,
      tags: [],
      opens: null,
      due: null,
      requires: [],
      ...meta,
      slug,
      number: Number.parseInt(slug, 10),
      tests: existsSync(testsPath) ? readJSON(testsPath) : [],
      body: existsSync(join(dir, 'README.md')) ? readFileSync(join(dir, 'README.md'), 'utf8') : '',
    }
  }).sort((a, b) => a.number - b.number)
}

export function loadParticipants(root = ROOT) {
  const base = join(root, 'submissions')
  return folders(base).map(login => {
    const profilePath = join(base, login, 'profile.json')
    const profile = existsSync(profilePath) ? readJSON(profilePath) : {}
    return {
      login,
      name: String(profile.name || login),
      bio: String(profile.bio || ''),
      team: profile.team || null,
      demo: profile.demo === true,
      demoDates: profile.demo === true ? profile.demoDates ?? {} : {},
      slugs: folders(join(base, login)),
    }
  })
}

/** Dates are inclusive: "2027-01-31" as a due date means until the end of that day, UTC. */
export const opensAt = date => (date ? Date.parse(date.length === 10 ? `${date}T00:00:00Z` : date) : -Infinity)
export const dueAt = date => (date ? Date.parse(date.length === 10 ? `${date}T23:59:59.999Z` : date) : Infinity)

/** Vercel clones only recent commits. The repo is public, so fetch the rest to get real submission dates. */
export function completeHistory(root = ROOT, env = process.env) {
  if (!env.VERCEL || env.VERCEL_GIT_PROVIDER !== 'github') return
  const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
  try {
    if (git(['rev-parse', '--is-shallow-repository']).trim() !== 'true') return
    git(['fetch', '--quiet', '--unshallow', `https://github.com/${env.VERCEL_GIT_REPO_OWNER}/${env.VERCEL_GIT_REPO_SLUG}.git`, env.VERCEL_GIT_COMMIT_SHA])
  } catch (error) {
    console.warn(`! Could not fetch full git history: ${error.message.split('\n')[0]}`)
  }
}

/** When each submission folder first landed in git. Empty when history is shallow, because dates would be wrong. */
export function submissionDates(root = ROOT) {
  const git = args => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })
  const dates = {}
  try {
    if (git(['rev-parse', '--is-shallow-repository']).trim() === 'true') return { dates, complete: false }
    // Newest first, so the oldest commit is written last and wins.
    const log = git(['-c', 'core.quotepath=off', 'log', '--no-renames', '--diff-filter=A', '--format=@%cI', '--name-only', '--relative', '--', 'submissions'])
    let when = null
    for (const line of log.split('\n')) {
      if (line.startsWith('@')) when = line.slice(1)
      else {
        const [base, login, slug, file] = line.split('/')
        if (base === 'submissions' && file) dates[`${login}/${slug}`] = new Date(when).toISOString()
      }
    }
    return { dates, complete: true }
  } catch {
    return { dates, complete: false }
  }
}

export function detectRepo(config, root = ROOT) {
  const { GITHUB_REPOSITORY, VERCEL_GIT_REPO_OWNER, VERCEL_GIT_REPO_SLUG } = process.env
  let slug = config.repo || GITHUB_REPOSITORY || (VERCEL_GIT_REPO_OWNER && `${VERCEL_GIT_REPO_OWNER}/${VERCEL_GIT_REPO_SLUG}`) || ''
  if (!slug) {
    try {
      const url = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
      slug = url.trim().match(/([^/:]+\/[^/]+?)(?:\.git)?$/)?.[1] ?? ''
    } catch { /* not a git checkout */ }
  }
  slug ||= 'your-name/your-repo'
  return { slug, url: `https://github.com/${slug}`, branch: config.branch }
}

const BADGES = [
  { id: 'first-solve', name: 'First solve', hint: 'First to fully solve a challenge', test: p => p.entries.some(e => e.firstSolve) },
  { id: 'full-clear', name: 'Full clear', hint: 'Solved every challenge', test: (p, n) => n > 0 && p.solved === n },
  { id: 'polyglot', name: 'Polyglot', hint: 'Used three or more languages', test: p => new Set(p.entries.map(e => e.language).filter(Boolean)).size >= 3 },
  { id: 'hard-mode', name: 'Hard mode', hint: 'Solved a hard challenge', test: p => p.entries.some(e => e.solved && e.difficulty === 'hard') },
]

/**
 * Pure scoring. `results` is keyed "login/slug" with { passed, language, missing }.
 * Results come from a job that ran untrusted code, so every number is clamped to what the challenge allows.
 */
export function score({ config, challenges, participants, results, dates }) {
  const people = participants.map(({ slugs, demoDates, ...person }) => {
    const entries = []
    for (const challenge of challenges) {
      if (!slugs.includes(challenge.slug)) continue
      const result = results[`${person.login}/${challenge.slug}`] ?? {}
      const total = challenge.tests.length
      const passed = Math.max(0, Math.min(total, Math.trunc(Number(result.passed)) || 0))
      const complete = !(result.missing?.length > 0)
      const fraction = !complete ? 0 : total ? passed / total : 1
      const submittedAt = demoDates[challenge.slug] ?? dates[`${person.login}/${challenge.slug}`] ?? null
      const late = submittedAt !== null && Date.parse(submittedAt) > dueAt(challenge.due)
      entries.push({
        slug: challenge.slug,
        difficulty: challenge.difficulty,
        max: challenge.points,
        passed,
        total,
        language: typeof result.language === 'string' ? result.language.slice(0, 20) : null,
        submittedAt,
        late,
        solved: fraction === 1,
        firstSolve: false,
        points: Math.round(challenge.points * fraction * (late ? 1 - config.scoring.latePenalty : 1)),
      })
    }
    return { ...person, entries }
  })

  for (const { slug } of challenges) {
    const first = people
      .flatMap(p => p.entries.filter(e => e.slug === slug && e.solved && !e.late && e.submittedAt).map(e => ({ e, login: p.login })))
      .sort((a, b) => Date.parse(a.e.submittedAt) - Date.parse(b.e.submittedAt) || a.login.localeCompare(b.login))[0]
    if (first) {
      first.e.firstSolve = true
      first.e.points += config.scoring.firstSolveBonus
    }
  }

  for (const p of people) {
    p.points = p.entries.reduce((sum, e) => sum + e.points, 0)
    p.solved = p.entries.filter(e => e.solved).length
    p.lastAt = p.entries.filter(e => e.points > 0 && e.submittedAt).map(e => e.submittedAt).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1) ?? null
    p.badges = BADGES.filter(b => b.test(p, challenges.length)).map(({ id, name, hint }) => ({ id, name, hint }))
  }
  // Same points: whoever got there first is ahead.
  const reached = p => (p.lastAt ? Date.parse(p.lastAt) : Number.MAX_SAFE_INTEGER)
  people.sort((a, b) => b.points - a.points || reached(a) - reached(b) || a.login.localeCompare(b.login))
  people.forEach((p, i) => { p.rank = i + 1 })

  const teams = config.teams.map(team => {
    const members = people.filter(p => p.team === team.id)
    const points = members.reduce((sum, p) => sum + p.points, 0)
    return { ...team, members: members.map(p => p.login), points, average: members.length ? Math.round((points / members.length) * 10) / 10 : 0 }
  }).sort((a, b) => b.average - a.average || a.name.localeCompare(b.name))
  teams.forEach((t, i) => { t.rank = i + 1 })

  return { participants: people, teams }
}
