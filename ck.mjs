#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { LOGIN, ROOT, SLUG, completeHistory, detectRepo, loadChallenges, loadConfig, loadParticipants, readJSON, score, submissionDates } from './cli/core.mjs'
import { LANGUAGES, findSolutions, gradeSubmission } from './cli/runner.mjs'
import { leaderboardCard, participantCard } from './cli/svg.mjs'
import { checkOwnership, checkSubmissionFiles, lint } from './cli/validate.mjs'

const HELP = `ChallengeKit

Taking part
  node ck.mjs join <github-username> [--name "Your Name"] [--team id]
  node ck.mjs start <github-username> <challenge> [--lang py]
  node ck.mjs test <github-username> <challenge>

Running a challenge
  node ck.mjs init --title "Winter of Code" [--tagline "..."]   removes the demo data
  node ck.mjs new <slug> --title "..." [--points 20] [--difficulty easy]
  node ck.mjs lint                                              checks your config and challenges

Used by the site build and CI
  node ck.mjs tools | grade | data | pr

Languages: ${Object.keys(LANGUAGES).join(', ')}`

const OUT = join(ROOT, '.ck')
const writeJSON = (path, data) => writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`)
const fail = message => { throw new Error(message) }

function findChallenge(text) {
  const all = loadChallenges()
  return all.find(c => c.slug === text || String(c.number) === String(Number(text))) ??
    fail(`No challenge "${text ?? ''}". Options: ${all.map(c => c.slug).join(', ')}`)
}

function loginFrom(text) {
  const login = (text ?? '').toLowerCase()
  return LOGIN.test(login) ? login : fail('Give your GitHub username, for example: node ck.mjs join octocat')
}

function join_([user], { name, team }) {
  const login = loginFrom(user)
  const { teams } = loadConfig()
  if (team && !teams.some(t => t.id === team)) fail(`Unknown team "${team}". Options: ${teams.map(t => t.id).join(', ') || 'none'}`)
  const dir = join(ROOT, 'submissions', login)
  const file = join(dir, 'profile.json')
  if (existsSync(file)) fail(`submissions/${login}/profile.json already exists`)
  mkdirSync(dir, { recursive: true })
  writeJSON(file, { name: name || user, bio: '', ...(team && { team }) })
  console.log(`Created submissions/${login}/profile.json\nNext: node ck.mjs start ${login} ${loadChallenges()[0]?.slug ?? '<challenge>'}`)
}

function start([user, which], { lang }) {
  const login = loginFrom(user)
  const challenge = findChallenge(which)
  if (lang && !LANGUAGES[lang]) fail(`Unknown language "${lang}". Options: ${Object.keys(LANGUAGES).join(', ')}`)
  if (!existsSync(join(ROOT, 'submissions', login, 'profile.json'))) fail(`Join first: node ck.mjs join ${login}`)
  const dir = join(ROOT, 'submissions', login, challenge.slug)
  if (existsSync(dir)) fail(`submissions/${login}/${challenge.slug} already exists`)
  const starter = join(ROOT, 'challenges', challenge.slug, 'starter')
  if (existsSync(starter)) cpSync(starter, dir, { recursive: true })
  mkdirSync(dir, { recursive: true })
  for (const file of challenge.requires) if (!existsSync(join(dir, file))) writeFileSync(join(dir, file), '')
  if (challenge.tests.length) writeFileSync(join(dir, `solution.${lang ?? 'py'}`), '')
  console.log(`Created submissions/${login}/${challenge.slug}/\nRead challenges/${challenge.slug}/README.md, then check your work: node ck.mjs test ${login} ${challenge.slug}`)
}

const describe = r => r.missing.length ? `missing ${r.missing.join('; ')}` : r.error ?? (r.total ? `${r.passed}/${r.total} tests passed` : 'all required files are present')

async function test([user, which]) {
  const login = loginFrom(user)
  const challenge = findChallenge(which)
  const dir = join(ROOT, 'submissions', login, challenge.slug)
  if (!existsSync(dir)) fail(`submissions/${login}/${challenge.slug} does not exist. Create it: node ck.mjs start ${login} ${challenge.slug}`)
  const result = await gradeSubmission(dir, challenge)
  for (const c of result.cases) {
    console.log(`${c.pass ? '✓' : '✗'} ${c.name}${c.pass || c.status === 'ok' ? '' : ` (${c.status})`}`)
    if (!c.pass) {
      const block = (label, text) => console.log(`    ${label}:\n${(text || '(nothing)').trimEnd().split('\n').slice(0, 20).map(l => `      ${l}`).join('\n')}`)
      block('input', c.input); block('expected', c.expected); block('got', c.actual)
      if (c.stderr) block('error output', c.stderr)
    }
  }
  console.log(`\n${challenge.title}: ${describe(result)}`)
  if (result.missing.length || result.error || result.passed < result.total) process.exitCode = 1
}

function init(_, { title, tagline }) {
  if (!title) fail('Give your challenge a title: node ck.mjs init --title "Winter of Code"')
  const path = join(ROOT, 'challenge.config.json')
  writeJSON(path, { ...readJSON(path), title, tagline: tagline || 'Solve challenges, open a pull request, climb the leaderboard.', repo: '' })
  const demo = loadParticipants().filter(p => p.demo)
  for (const p of demo) rmSync(join(ROOT, 'submissions', p.login), { recursive: true })
  console.log(`"${title}" is ready. Removed ${demo.length} demo participants.\nEdit challenge.config.json for teams and scoring, and challenges/ for the tasks.`)
}

function create([slug], { title, points, difficulty }) {
  if (!SLUG.test(slug ?? '')) fail('Give a slug such as 07-my-challenge')
  if (points !== undefined && !(Number.isInteger(Number(points)) && Number(points) > 0)) fail('--points must be a whole number above 0')
  const dir = join(ROOT, 'challenges', slug)
  if (existsSync(dir)) fail(`challenges/${slug} already exists`)
  mkdirSync(dir, { recursive: true })
  const name = title || slug.replace(/^\d+-/, '').replaceAll('-', ' ')
  writeJSON(join(dir, 'challenge.json'), { title: name, summary: '', difficulty: difficulty || 'easy', points: Number(points ?? 20), tags: [], opens: null, due: null })
  writeJSON(join(dir, 'tests.json'), [{ name: 'Example', input: '1 2\n', expected: '3' }])
  writeFileSync(join(dir, 'README.md'), 'Describe the task here.\n\n## Input\n\nTwo integers on one line.\n\n## Output\n\nTheir sum.\n\n## Example\n\n```text\n1 2\n```\n\n```text\n3\n```\n')
  console.log(`Created challenges/${slug}/ with a README, settings and one example test.`)
}

async function gradeMany(jobs) {
  const results = {}
  const queue = [...jobs]
  const worker = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      results[`${job.login}/${job.challenge.slug}`] = await gradeSubmission(join(ROOT, 'submissions', job.login, job.challenge.slug), job.challenge)
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, worker))
  return results
}

// Package names on Amazon Linux 2023, which Vercel builds on.
const PACKAGES = { python3: 'python3', go: 'golang', rustc: 'rust', gcc: 'gcc', 'g++': 'gcc-c++', java: 'java-21-amazon-corretto-devel', ruby: 'ruby3.2', php: 'php8.3-cli' }

/** Installs only the languages that submissions actually use. Does nothing where they are already present. */
function tools() {
  const needed = new Set(loadParticipants().flatMap(p => p.slugs.flatMap(slug => findSolutions(join(ROOT, 'submissions', p.login, slug)).map(ext => (LANGUAGES[ext].compile ?? LANGUAGES[ext].run)[0]))))
  const missing = [...needed].filter(tool => PACKAGES[tool] && spawnSync(tool, ['--version']).error)
  if (!missing.length) return console.log('Every language in use is installed.')
  if (spawnSync('dnf', ['--version']).error) return console.warn(`! Not installed: ${missing.join(', ')}`)
  console.log(`Installing ${missing.join(', ')}`)
  spawnSync('dnf', ['install', '-y', '-q', ...missing.map(tool => PACKAGES[tool])], { stdio: 'inherit' })
}

/** Runs submitted code. In CI this happens in a job with no write access. */
async function grade() {
  const challenges = loadChallenges()
  const jobs = loadParticipants().flatMap(p => challenges.filter(c => p.slugs.includes(c.slug)).map(challenge => ({ login: p.login, challenge })))
  const full = await gradeMany(jobs)
  const slim = {}
  for (const [key, { passed, total, language, missing, error }] of Object.entries(full).sort(([a], [b]) => a.localeCompare(b))) {
    slim[key] = { passed, total, language, missing, error }
    if (error) console.warn(`! ${key}: ${error.split('\n')[0]}`)
  }
  // On a server, a missing language would quietly turn good solutions into zeros. Keep the last good site instead.
  const unavailable = [...new Set(Object.values(full).map(r => r.unavailable).filter(Boolean))]
  if (unavailable.length && process.env.CI) fail(`This machine cannot grade every submission. Missing: ${unavailable.join(', ')}`)
  mkdirSync(OUT, { recursive: true })
  writeJSON(join(OUT, 'results.json'), slim)
  console.log(`Graded ${jobs.length} submissions`)
}

/** Turns results into the data the site is built from. Never runs submitted code. */
function data() {
  const config = loadConfig()
  const challenges = loadChallenges()
  const participants = loadParticipants()
  const resultsPath = join(OUT, 'results.json')
  if (!existsSync(resultsPath)) fail('No results yet. Run: node ck.mjs grade')
  completeHistory()
  const { dates, complete } = submissionDates()
  if (!complete) console.warn('! Full git history is not available, so deadlines and first-solve bonuses are not applied.')
  const board = score({ config, challenges, participants, results: readJSON(resultsPath), dates })
  writeJSON(join(OUT, 'site.json'), {
    config, repo: detectRepo(config), generatedAt: new Date().toISOString(),
    challenges, ...board,
  })
  for (const dir of ['cards', 'api']) {
    rmSync(join(ROOT, 'public', dir), { recursive: true, force: true })
    mkdirSync(join(ROOT, 'public', dir), { recursive: true })
  }
  for (const person of board.participants) writeFileSync(join(ROOT, 'public/cards', `${person.login}.svg`), participantCard({ person, config, challenges }))
  // The underscore keeps this from colliding with a participant, since GitHub usernames cannot contain one.
  writeFileSync(join(ROOT, 'public/cards/_leaderboard.svg'), leaderboardCard({ participants: board.participants, config, challenges }))
  writeJSON(join(ROOT, 'public/api/leaderboard.json'), {
    title: config.title,
    participants: board.participants.map(({ rank, login, name, team, points, solved }) => ({ rank, login, name, team, points, solved })),
    teams: board.teams,
  })
  console.log(`Scored ${board.participants.length} participants across ${challenges.length} challenges`)
}

function runLint() {
  const errors = lint({ config: loadConfig(), challenges: loadChallenges(), participants: loadParticipants() })
  if (errors.length) fail(`Found ${errors.length} problem${errors.length > 1 ? 's' : ''}:\n${errors.map(e => `  - ${e}`).join('\n')}`)
  console.log('Everything looks good.')
}

/** Checks a pull request. Reads PR_AUTHOR, PR_ROLE and a NUL-separated list of changed files. */
async function pr(_, { files: listPath }) {
  const author = process.env.PR_AUTHOR || fail('PR_AUTHOR is not set')
  const files = readFileSync(listPath ?? fail('--files is required'), 'utf8').split('\0').filter(Boolean)
  const report = text => {
    console.log(text)
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`)
  }
  const maintainer = ['OWNER', 'MEMBER', 'COLLABORATOR'].includes(process.env.PR_ROLE)
  const { kind, errors } = checkOwnership(files, author)
  if (kind === 'project') return report('This pull request changes the project itself, not a submission. Nothing to grade.')
  if (errors.length && maintainer) return report('Maintainer change across several folders. Skipping submission checks.')

  const challenges = loadChallenges()
  if (!errors.length) errors.push(...checkSubmissionFiles({ root: ROOT, files, author, config: loadConfig(), challenges }))
  if (errors.length) {
    report(`## This submission needs a fix\n\n${errors.slice(0, 30).map(e => `- ${e}`).join('\n')}`)
    process.exitCode = 1
    return
  }
  const login = author.toLowerCase()
  const touched = new Set(files.map(f => f.split('/')).filter(p => p.length > 3).map(p => p[2]))
  const jobs = challenges.filter(c => touched.has(c.slug) && existsSync(join(ROOT, 'submissions', login, c.slug))).map(challenge => ({ login, challenge }))
  if (!jobs.length) return report('## Welcome!\n\nYour profile looks good.')
  const results = await gradeMany(jobs)
  const rows = jobs.map(({ challenge }) => {
    const r = results[`${login}/${challenge.slug}`]
    const accepted = !r.missing.length && !r.error && (!r.total || r.passed > 0)
    if (!accepted) process.exitCode = 1
    const failed = r.cases.filter(c => !c.pass).map(c => c.name).join(', ')
    const cell = `${describe(r)}${failed ? `. Failing: ${failed}` : ''}`.replace(/\s*\n\s*/g, ' ').replaceAll('|', '\\|').slice(0, 600)
    return `| ${challenge.title} | ${accepted ? 'Accepted' : 'Needs a fix'} | ${cell} |`
  })
  report(`## Results\n\n| Challenge | Status | Details |\n| --- | --- | --- |\n${rows.join('\n')}\n\nRun the same check locally: \`node ck.mjs test ${login} ${jobs[0].challenge.slug}\``)
}

const commands = { join: join_, start, test, init, new: create, lint: runLint, tools, grade, data, pr }
try {
  const string = { type: 'string' }
  const { values, positionals: [command, ...rest] } = parseArgs({
    allowPositionals: true,
    options: { name: string, team: string, lang: string, title: string, tagline: string, points: string, difficulty: string, files: string, help: { type: 'boolean', short: 'h' } },
  })
  if (!command || values.help) console.log(HELP)
  else if (!Object.hasOwn(commands, command)) fail(`Unknown command "${command}".\n\n${HELP}`)
  else await commands[command](rest, values)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
