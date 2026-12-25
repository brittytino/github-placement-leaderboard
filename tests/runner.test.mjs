import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, test } from 'node:test'
import { LANGUAGES, gradeSubmission } from '../cli/runner.mjs'
import { normalize } from '../cli/shared.mjs'

const sum = { requires: [], tests: [{ name: 'a', input: '1 2\n', expected: '3' }, { name: 'b', input: '10 -4\n', expected: '6\n' }] }

async function grade(t, files, challenge = sum, options) {
  const dir = mkdtempSync(join(tmpdir(), 'ck-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, name), text)
  return gradeSubmission(dir, challenge, options)
}

const programs = {
  py: 'print(sum(map(int, input().split())))',
  js: "const [a, b] = require('fs').readFileSync(0, 'utf8').split(' ').map(Number); console.log(a + b)",
  mjs: "import { readFileSync } from 'node:fs'; const [a, b] = readFileSync(0, 'utf8').split(' ').map(Number); console.log(a + b)",
  ts: "import { readFileSync } from 'node:fs'; const [a, b]: number[] = readFileSync(0, 'utf8').split(' ').map(Number); console.log(a + b)",
  go: 'package main\nimport "fmt"\nfunc main() { var a, b int; fmt.Scan(&a, &b); fmt.Println(a + b) }',
  rs: 'fn main() { let mut s = String::new(); std::io::stdin().read_line(&mut s).unwrap(); println!("{}", s.split_whitespace().map(|x| x.parse::<i32>().unwrap()).sum::<i32>()); }',
  c: '#include <stdio.h>\nint main(void) { int a, b; scanf("%d %d", &a, &b); printf("%d\\n", a + b); return 0; }',
  cpp: '#include <iostream>\nint main() { int a, b; std::cin >> a >> b; std::cout << a + b; }',
  java: 'import java.util.*; class Main { public static void main(String[] x) { Scanner s = new Scanner(System.in); System.out.println(s.nextInt() + s.nextInt()); } }',
  rb: 'puts gets.split.sum(&:to_i)',
  php: '<?php echo array_sum(explode(" ", trim(fgets(STDIN))));',
  sh: 'read -r a b; echo $((a + b))',
}

describe('languages', { concurrency: 3 }, () => {
  for (const [ext, { name, compile, run }] of Object.entries(LANGUAGES)) {
    const tool = (compile ?? run)[0]
    const installed = spawnSync(tool, [tool === 'go' ? 'version' : '--version']).status === 0
    test(`${name} (.${ext})`, { skip: !installed && `${tool} is not installed` }, async t => {
      const result = await grade(t, { [`solution.${ext}`]: programs[ext] })
      assert.equal(result.error, null)
      assert.equal(result.passed, 2, JSON.stringify(result.cases))
      assert.equal(result.language, name)
    })
  }
})

test('wrong answers earn partial credit', async t => {
  assert.equal((await grade(t, { 'solution.py': 'print(3)' })).passed, 1)
})

test('right output does not count when the program crashes', async t => {
  assert.equal((await grade(t, { 'solution.py': programs.py + '\nraise SystemExit(1)' })).passed, 0)
})

test('an endless loop is stopped', async t => {
  const started = Date.now()
  const result = await grade(t, { 'solution.py': 'while True: pass' }, sum, { timeout: 300 })
  assert.equal(result.cases[0].status, 'timeout')
  assert.ok(Date.now() - started < 5000)
})

test('a background process cannot keep the grader waiting', async t => {
  const started = Date.now()
  const result = await grade(t, { 'solution.sh': 'sleep 30 &\nread -r a b; echo $((a + b))' })
  assert.equal(result.passed, 2)
  assert.ok(Date.now() - started < 8000)
})

test('endless output is stopped', async t => {
  const result = await grade(t, { 'solution.sh': 'yes' })
  assert.equal(result.cases[0].status, 'too much output')
})

test('submissions cannot see environment variables such as tokens', async t => {
  process.env.CK_SECRET = 'hunter2'
  t.after(() => { delete process.env.CK_SECRET })
  const probe = { requires: [], tests: [{ name: 'env', input: '', expected: 'unset' }] }
  assert.equal((await grade(t, { 'solution.sh': 'echo "${CK_SECRET:-unset}"' }, probe)).passed, 1)
})

test('compile errors are reported', async t => {
  const result = await grade(t, { 'solution.c': 'int main( {' })
  assert.match(result.error, /Compile failed/)
})

test('missing, empty, duplicate and symlinked files are rejected', async t => {
  assert.equal((await grade(t, {})).missing.length, 1)
  assert.equal((await grade(t, { 'solution.py': '', 'solution.js': '' })).missing.length, 1)
  const essay = { requires: ['README.md'], tests: [] }
  assert.deepEqual((await grade(t, { 'README.md': '' }, essay)).missing, ['README.md'])
  assert.deepEqual((await grade(t, { 'README.md': 'hi' }, essay)).missing, [])
  const dir = mkdtempSync(join(tmpdir(), 'ck-test-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  symlinkSync('/etc/hostname', join(dir, 'README.md'))
  assert.equal((await gradeSubmission(dir, essay)).missing.length, 1)
})

test('trailing whitespace is ignored, everything else counts', () => {
  assert.equal(normalize('a  \r\nb\n\n'), 'a\nb')
  assert.notEqual(normalize(' a'), normalize('a'))
})

test('a missing language is reported as unavailable, not as a wrong answer', async t => {
  const path = process.env.PATH
  t.after(() => { process.env.PATH = path })
  process.env.PATH = '/nowhere'
  assert.equal((await grade(t, { 'solution.go': programs.go })).unavailable, 'go')
  assert.equal((await grade(t, { 'solution.rb': programs.rb })).unavailable, 'ruby')
})
