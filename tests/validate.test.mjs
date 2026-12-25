import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { loadChallenges, loadConfig, loadParticipants } from '../cli/core.mjs'
import { checkOwnership, checkSubmissionFiles, lint } from '../cli/validate.mjs'

const errors = (files, author = 'Octocat') => checkOwnership(files, author).errors.length

test('people can change their own folder only', () => {
  assert.equal(errors(['submissions/octocat/profile.json', 'submissions/octocat/01-one/solution.py']), 0)
  assert.equal(errors(['submissions/hubot/profile.json']), 1)
  assert.equal(errors(['submissions/octocat-2/profile.json']), 1)
  assert.equal(errors(['submissions/Octocat/profile.json']), 1)
  assert.equal(errors(['submissions/octocat']), 1)
  assert.equal(errors(['submissions/octocat/profile.json', '.github/workflows/check.yml']), 1)
})

test('changes outside submissions are project changes', () => {
  assert.equal(checkOwnership(['README.md'], 'octocat').kind, 'project')
})

const config = { teams: [{ id: 'a', name: 'A' }] }
const challenges = [{ slug: '01-one' }, { slug: '02-later', opens: '2027-02-01' }]
function check(t, files, { link } = {}) {
  const root = mkdtempSync(join(tmpdir(), 'ck-test-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const [name, text] of Object.entries(files)) {
    const path = join(root, 'submissions/octocat', name)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, text)
  }
  if (link) symlinkSync('/etc/passwd', join(root, 'submissions/octocat', link))
  const changed = [...Object.keys(files), ...(link ? [link] : [])].map(f => `submissions/octocat/${f}`)
  return checkSubmissionFiles({ root, files: changed, author: 'octocat', config, challenges, now: Date.parse('2027-01-15') })
}
const profile = '{"name":"Octo"}'

test('a normal submission passes', t => assert.deepEqual(check(t, { 'profile.json': profile, '01-one/solution.py': '1' }), []))
test('a profile is optional', t => assert.deepEqual(check(t, { '01-one/solution.py': '1' }), []))
test('leaving is allowed', t => assert.deepEqual(check(t, {}), []))
test('participants cannot mark themselves as demo to fake dates', t => {
  assert.equal(check(t, { 'profile.json': '{"name":"x","demo":true}' }).length, 1)
})
test('bad profiles are explained', t => {
  assert.match(check(t, { 'profile.json': '{oops' })[0], /Cannot read/)
  assert.match(check(t, { 'profile.json': '{"team":"z"}' })[0], /unknown team/)
})
test('unknown, unopened and misplaced work is rejected', t => {
  assert.match(check(t, { 'profile.json': profile, '09-nope/a': '1' })[0], /not a challenge/)
  assert.match(check(t, { 'profile.json': profile, '02-later/a': '1' })[0], /does not open/)
  assert.match(check(t, { 'profile.json': profile, 'solution.py': '1' })[0], /inside a challenge folder/)
})
test('symlinks and huge files are rejected', t => {
  assert.match(check(t, { 'profile.json': profile, '01-one/a': '1' }, { link: '01-one/b' })[0], /symlinks/)
  assert.match(check(t, { 'profile.json': profile, '01-one/a': 'x'.repeat(1_000_001) })[0], /1 MB/)
})

test('this repository is valid', () => {
  assert.deepEqual(lint({ config: loadConfig(), challenges: loadChallenges(), participants: loadParticipants() }), [])
})
