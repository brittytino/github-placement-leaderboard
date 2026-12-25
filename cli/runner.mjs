// Runs a submission against stdin/stdout test cases.
import { spawn } from 'node:child_process'
import { cpSync, existsSync, lstatSync, mkdtempSync, readdirSync, rmSync, statSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'

const TIMEOUT = 10_000
const COMPILE_TIMEOUT = 60_000
const MAX_OUTPUT = 1_000_000

export const LANGUAGES = {
  py: { name: 'Python', run: ['python3', 'solution.py'] },
  js: { name: 'JavaScript', run: ['node', 'solution.js'] },
  mjs: { name: 'JavaScript', run: ['node', 'solution.mjs'] },
  ts: { name: 'TypeScript', run: ['node', 'solution.ts'] },
  go: { name: 'Go', compile: ['go', 'build', '-o', 'solution.bin', 'solution.go'], run: ['./solution.bin'] },
  rs: { name: 'Rust', compile: ['rustc', '-O', '-o', 'solution.bin', 'solution.rs'], run: ['./solution.bin'] },
  c: { name: 'C', compile: ['gcc', '-O2', '-o', 'solution.bin', 'solution.c', '-lm'], run: ['./solution.bin'] },
  cpp: { name: 'C++', compile: ['g++', '-O2', '-std=c++17', '-o', 'solution.bin', 'solution.cpp'], run: ['./solution.bin'] },
  java: { name: 'Java', run: ['java', 'solution.java'] },
  rb: { name: 'Ruby', run: ['ruby', 'solution.rb'] },
  php: { name: 'PHP', run: ['php', 'solution.php'] },
  sh: { name: 'Bash', run: ['bash', 'solution.sh'] },
}

export const isPlainFile = path => existsSync(path) && lstatSync(path).isFile()

export function findSolutions(dir) {
  return Object.keys(LANGUAGES).filter(ext => isPlainFile(join(dir, `solution.${ext}`)))
}

export const hasSymlink = dir =>
  readdirSync(dir, { recursive: true, withFileTypes: true }).some(entry => entry.isSymbolicLink())

/** Ignore trailing spaces and trailing blank lines, which are never what a challenge is about. */
export const normalize = text => text.replace(/\r\n/g, '\n').split('\n').map(l => l.trimEnd()).join('\n').trimEnd()

function execute([command, ...args], { cwd, input = '', timeout }) {
  return new Promise(done => {
    // A clean environment: submissions never see tokens or CI variables.
    // rustc is a rustup shim that looks for its toolchain in the real home folder.
    const RUSTUP_HOME = process.env.RUSTUP_HOME ?? join(homedir(), '.rustup')
    const env = { RUSTUP_HOME, PATH: process.env.PATH, HOME: cwd, TMPDIR: cwd, LANG: 'C.UTF-8', GOCACHE: join(cwd, '.gocache'), GOFLAGS: '-mod=mod' }
    const child = spawn(command, args, { cwd, env, detached: true, stdio: ['pipe', 'pipe', 'pipe'] })
    let stdout = '', stderr = '', reason = null, settled = false
    const kill = why => {
      reason ??= why
      try { process.kill(-child.pid, 'SIGKILL') } catch { /* already gone */ }
    }
    const finish = result => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      kill('done') // also stops anything the program left running
      child.stdout.destroy()
      child.stderr.destroy()
      done({ stdout, stderr, ...result })
    }
    const timer = setTimeout(() => { kill('timeout'); finish({ status: 'timeout' }) }, timeout)
    child.stdout.on('data', d => { stdout += d; if (stdout.length > MAX_OUTPUT) { kill('output'); finish({ status: 'too much output' }) } })
    child.stderr.on('data', d => { if (stderr.length < 20_000) stderr += d })
    child.stdin.on('error', () => { /* program exited without reading its input */ })
    child.on('error', error => finish({ status: error.code === 'ENOENT' ? 'no runtime' : 'error', stderr: error.message }))
    child.on('exit', code => {
      // Give buffered output a moment to arrive, without waiting on background processes that hold the pipe.
      const end = () => finish({ status: code === 0 ? 'ok' : 'crashed' })
      child.once('close', end)
      setTimeout(end, 500).unref()
    })
    child.stdin.end(input)
  })
}

/** Grade one submission folder. Returns { passed, total, language, missing, cases, error }. */
export async function gradeSubmission(dir, challenge, { timeout = TIMEOUT } = {}) {
  const total = challenge.tests.length
  const base = { passed: 0, total, language: null, missing: [], cases: [], error: null }
  if (hasSymlink(dir)) return { ...base, missing: ['regular files only (symlinks are not allowed)'] }
  const missing = challenge.requires.filter(f => !isPlainFile(join(dir, f)) || statSync(join(dir, f)).size === 0)
  const found = findSolutions(dir)
  if (total && !found.length) missing.push('solution.<ext> (for example solution.py)')
  if (found.length > 1) return { ...base, missing: [`a single solution file (found ${found.map(e => `solution.${e}`).join(', ')})`] }
  const language = found.length ? LANGUAGES[found[0]] : null
  if (!total || missing.length) return { ...base, language: language?.name ?? null, missing }

  const work = mkdtempSync(join(tmpdir(), 'ck-'))
  try {
    cpSync(dir, work, { recursive: true })
    if (language.compile) {
      const built = await execute(language.compile, { cwd: work, timeout: COMPILE_TIMEOUT })
      if (built.status !== 'ok') {
        const why = built.status === 'no runtime' ? `${language.compile[0]} is not installed` : `Compile failed: ${built.stderr.slice(0, 2000)}`
        return { ...base, language: language.name, error: why }
      }
    }
    const cases = []
    for (const test of challenge.tests) {
      const out = await execute(language.run, { cwd: work, input: test.input, timeout })
      if (out.status === 'no runtime') return { ...base, language: language.name, error: `${language.run[0]} is not installed` }
      const pass = out.status === 'ok' && normalize(out.stdout) === normalize(test.expected)
      cases.push({ name: test.name, pass, status: out.status, input: test.input, expected: test.expected, actual: out.stdout.slice(0, 2000), stderr: out.stderr.slice(0, 2000) })
    }
    return { ...base, language: language.name, cases, passed: cases.filter(c => c.pass).length }
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
}
