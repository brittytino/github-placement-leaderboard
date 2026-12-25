import assert from 'node:assert/strict'
import { test } from 'node:test'
import { score } from '../cli/core.mjs'
import { participantCard } from '../cli/svg.mjs'

const config = { title: 'T', accent: '#d5f13c', scoring: { latePenalty: 0.5, firstSolveBonus: 5 }, teams: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }] }
const challenges = [
  { slug: '01-one', points: 20, difficulty: 'easy', due: '2027-01-10', tests: [{}, {}] },
  { slug: '02-two', points: 10, difficulty: 'hard', due: null, tests: [] },
]
const person = (login, slugs, team = null) => ({ login, name: login, team, slugs, demoDates: {} })
const run = (participants, results, dates = {}) => score({ config, challenges, participants, results, dates })
const find = (board, login) => board.participants.find(p => p.login === login)

test('points follow the share of tests passed', () => {
  assert.equal(run([person('x', ['01-one'])], { 'x/01-one': { passed: 1 } }).participants[0].points, 10)
})

test('the due date includes the whole day, then the penalty applies', () => {
  const board = run([person('x', ['01-one']), person('y', ['01-one'])], { 'x/01-one': { passed: 2 }, 'y/01-one': { passed: 2 } },
    { 'x/01-one': '2027-01-10T23:00:00Z', 'y/01-one': '2027-01-11T00:00:01Z' })
  assert.equal(find(board, 'x').points, 25)
  assert.equal(find(board, 'y').points, 10)
})

test('the first full solve gets the bonus, by time and not by name', () => {
  const board = run([person('a', ['02-two']), person('b', ['02-two'])], { 'a/02-two': {}, 'b/02-two': {} },
    { 'a/02-two': '2027-01-02T00:00:00Z', 'b/02-two': '2027-01-01T00:00:00Z' })
  assert.equal(find(board, 'b').points, 15)
  assert.equal(find(board, 'a').points, 10)
})

test('forged results cannot exceed the maximum', () => {
  const board = run([person('x', ['01-one'])], { 'x/01-one': { passed: 9999, total: 1 } })
  assert.equal(board.participants[0].points, 20)
  assert.equal(run([person('x', ['01-one'])], { 'x/01-one': { passed: 'lots' } }).participants[0].points, 0)
})

test('missing files score nothing', () => {
  assert.equal(run([person('x', ['02-two'])], { 'x/02-two': { missing: ['README.md'] } }).participants[0].points, 0)
})

test('ties go to whoever got there first', () => {
  const board = run([person('a', ['01-one']), person('b', ['01-one'])], { 'a/01-one': { passed: 1 }, 'b/01-one': { passed: 1 } },
    { 'a/01-one': '2027-01-03T00:00:00Z', 'b/01-one': '2027-01-02T00:00:00Z' })
  assert.deepEqual(board.participants.map(p => p.login), ['b', 'a'])
})

test('teams rank by average, and empty teams score zero', () => {
  const { teams } = run([person('x', ['02-two'], 'b'), person('y', [], 'b')], { 'x/02-two': {} })
  assert.deepEqual(teams.map(t => [t.id, t.average]), [['b', 5], ['a', 0]])
})

test('names are escaped in share cards', () => {
  const svg = participantCard({ person: { name: '<script>"&', rank: 1, points: 1, solved: 0, entries: [] }, config, challenges })
  assert.ok(!svg.includes('<script>'))
})
