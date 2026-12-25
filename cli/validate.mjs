// Decides whether a pull request only touches what its author owns, and whether the repo's own data is well formed.
import { existsSync, lstatSync } from 'node:fs'
import { join } from 'node:path'
import { DIFFICULTIES, LOGIN, SLUG, dueAt, opensAt, readJSON } from './core.mjs'

const MAX_FILE = 1_000_000
const MAX_FILES = 50
const PROFILE_KEYS = ['name', 'bio', 'team']

/**
 * Ownership only, from paths alone. The auto-merge workflow relies on this,
 * so it must never depend on the contents of the pull request.
 */
export function checkOwnership(files, author) {
  const owner = author.toLowerCase()
  const inside = files.filter(f => f.startsWith('submissions/'))
  if (!inside.length) return { kind: 'project', errors: [] }
  const errors = []
  for (const file of files) {
    const [base, login, ...rest] = file.split('/')
    if (base !== 'submissions') errors.push(`${file}: submission pull requests can only change files in submissions/${owner}/`)
    else if (login !== owner || !rest.length) errors.push(`${file}: you can only change submissions/${owner}/ (your GitHub username, lowercase)`)
  }
  return { kind: 'submission', errors }
}

export function checkProfile(path, config) {
  if (!existsSync(path)) return ['profile.json is missing. Create it with: node ck.mjs join <your-github-username>']
  let profile
  try { profile = readJSON(path) } catch (error) { return [error.message] }
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) return ['profile.json must be a JSON object']
  const errors = Object.keys(profile).filter(k => !PROFILE_KEYS.includes(k)).map(k => `profile.json: unknown field "${k}"`)
  for (const [key, max] of [['name', 50], ['bio', 160]]) {
    if (profile[key] !== undefined && (typeof profile[key] !== 'string' || profile[key].length > max)) errors.push(`profile.json: "${key}" must be text of at most ${max} characters`)
  }
  if (profile.team && !config.teams.some(t => t.id === profile.team)) {
    errors.push(`profile.json: unknown team "${profile.team}". Choose from: ${config.teams.map(t => t.id).join(', ') || '(this challenge has no teams)'}`)
  }
  return errors
}

export function checkSubmissionFiles({ root, files, author, config, challenges, now = Date.now() }) {
  const owner = author.toLowerCase()
  const home = join(root, 'submissions', owner)
  // Leaving is allowed: a pull request that deletes the whole folder has nothing left to check.
  if (!existsSync(home)) return []
  const errors = checkProfile(join(home, 'profile.json'), config)
  const mine = files.filter(f => f.startsWith(`submissions/${owner}/`))
  if (mine.length > MAX_FILES) errors.push(`Too many files (${mine.length}). The limit is ${MAX_FILES}; leave out build output and node_modules.`)
  const slugs = new Set()
  for (const file of mine) {
    const parts = file.split('/')
    if (parts.length === 3) {
      if (parts[2] !== 'profile.json') errors.push(`${file}: put solutions inside a challenge folder, such as submissions/${owner}/${challenges[0]?.slug ?? '01-example'}/`)
    } else slugs.add(parts[2])
    const abs = join(root, file)
    let info
    try { info = lstatSync(abs) } catch { continue } // deleted in this pull request
    if (info.isSymbolicLink()) errors.push(`${file}: symlinks are not allowed`)
    else if (info.size > MAX_FILE) errors.push(`${file}: larger than 1 MB`)
  }
  for (const slug of slugs) {
    const challenge = challenges.find(c => c.slug === slug)
    if (!challenge) errors.push(`"${slug}" is not a challenge. Options: ${challenges.map(c => c.slug).join(', ')}`)
    else if (now < opensAt(challenge.opens)) errors.push(`"${slug}" does not open until ${challenge.opens}`)
  }
  return errors
}

const isDate = value => value == null || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) && !Number.isNaN(Date.parse(value)))

/** Catches organizer mistakes before they break the site. */
export function lint({ config, challenges, participants }) {
  const errors = []
  if (!/^#[0-9a-f]{6}$/i.test(config.accent)) errors.push('challenge.config.json: accent must be a color such as #d5f13c')
  if (config.repo && !/^[\w.-]+\/[\w.-]+$/.test(config.repo)) errors.push('challenge.config.json: repo must look like owner/name')
  const { latePenalty, firstSolveBonus } = config.scoring
  if (!(latePenalty >= 0 && latePenalty <= 1)) errors.push('challenge.config.json: latePenalty must be between 0 and 1')
  if (!(Number.isInteger(firstSolveBonus) && firstSolveBonus >= 0)) errors.push('challenge.config.json: firstSolveBonus must be a whole number, 0 or more')
  const numbers = new Set()
  for (const c of challenges) {
    const at = `challenges/${c.slug}`
    if (!SLUG.test(c.slug)) errors.push(`${at}: folder names look like 01-my-challenge`)
    if (numbers.has(c.number)) errors.push(`${at}: number ${c.number} is used twice`)
    numbers.add(c.number)
    if (!c.title) errors.push(`${at}: title is missing`)
    if (!c.body.trim()) errors.push(`${at}: README.md is missing or empty`)
    if (!DIFFICULTIES.includes(c.difficulty)) errors.push(`${at}: difficulty must be ${DIFFICULTIES.join(', ')}`)
    if (!(Number.isInteger(c.points) && c.points > 0)) errors.push(`${at}: points must be a whole number above 0`)
    if (!isDate(c.opens) || !isDate(c.due)) errors.push(`${at}: dates look like 2027-01-31`)
    else if (c.opens && c.due && opensAt(c.opens) > dueAt(c.due)) errors.push(`${at}: due is before opens`)
    if (!c.tests.length && !c.requires.length) errors.push(`${at}: add tests.json, or list files in "requires"`)
    c.tests.forEach((t, i) => {
      if (typeof t.name !== 'string' || typeof t.input !== 'string' || typeof t.expected !== 'string') errors.push(`${at}/tests.json: test ${i + 1} needs name, input and expected as text`)
    })
  }
  for (const p of participants) {
    if (!LOGIN.test(p.login)) errors.push(`submissions/${p.login}: folder must be a lowercase GitHub username`)
    for (const slug of p.slugs) if (!challenges.some(c => c.slug === slug)) errors.push(`submissions/${p.login}/${slug}: no such challenge`)
  }
  return errors
}
