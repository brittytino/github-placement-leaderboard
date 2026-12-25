'use client'
import dynamic from 'next/dynamic'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { type Lang, type Outcome, runTest, warm } from '@/lib/play'
import type { Test } from '@/lib/site'
import { markSolved, read, save, useStored } from '@/lib/store'
import { burst } from './Confetti'

const Editor = dynamic(() => import('./Editor'), { ssr: false, loading: () => <p className="editor-wait">Opening the editor</p> })

const STARTERS: Record<Lang, string> = {
  js: "const input = require('node:fs').readFileSync(0, 'utf8')\nconst lines = input.trim().split('\\n')\n\n// Print your answer\nconsole.log(lines[0])\n",
  py: 'import sys\n\nlines = sys.stdin.read().splitlines()\n\n# Print your answer\nprint(lines[0])\n',
}
const LANGS: [Lang, string][] = [['js', 'JavaScript'], ['py', 'Python']]

export interface Target { slug: string; title: string; points: number; color: string }
interface RepoRef { url: string; branch: string }
const LOGIN = /^[a-z0-9](?:[a-z0-9-]{0,38})$/

/** Opens GitHub's "new file" page with everything filled in. GitHub forks the repo if it needs to. */
export function Submit({ repo, target, file, code, taken }: { repo: RepoRef; target: Target; file: string; code: string; taken: string[] }) {
  const login = useStored('login')
  const clean = login.trim().replace(/^@/, '').toLowerCase()
  const valid = LOGIN.test(clean)
  const [copied, setCopied] = useState(false)
  const path = `submissions/${clean}/${target.slug}`
  const again = taken.includes(clean)
  const filled = `${repo.url}/new/${repo.branch}?${new URLSearchParams({ filename: `${path}/${file}`, value: code })}`
  const long = filled.length > 7500
  const href = again ? `${repo.url}/tree/${repo.branch}/${path}` : long ? `${repo.url}/new/${repo.branch}?${new URLSearchParams({ filename: `${path}/${file}` })}` : filled
  const paste = again || long
  const go = () => { if (paste) navigator.clipboard?.writeText(code).then(() => setCopied(true), () => {}) }
  return (
    <div className="submit">
      <label>GitHub username<input value={login} onChange={e => save('login', e.target.value)} placeholder="your-username" autoCapitalize="none" autoComplete="username" spellCheck={false} /></label>
      {valid
        ? <a className="button" href={href} target="_blank" rel="noreferrer" onClick={go}>{paste ? 'Copy and open GitHub' : 'Submit on GitHub'}</a>
        : <button type="button" className="button" disabled>Submit on GitHub</button>}
      <p role="status">
        {copied ? 'Copied. Paste it into the file on GitHub.'
          : login && !valid ? 'That is not a valid GitHub username.'
          : again ? 'You already have an entry. Open your file on GitHub and paste the new version over it.'
          : 'GitHub opens with your work filled in. Commit it there and open the pull request it offers.'}
      </p>
    </div>
  )
}

const MARK = { idle: '', running: '', pass: '✓', fail: '✕', error: '!', timeout: '!' }
const SAY = { idle: 'not run', running: 'running', pass: 'passed', fail: 'wrong answer', error: 'crashed', timeout: 'too slow' }

export default function Playground({ target, tests, repo, taken, starters }: { target: Target; tests: Test[]; repo: RepoRef; taken: string[]; starters?: Partial<Record<Lang, string>> }) {
  const [ready, setReady] = useState(false)
  const [lang, setLang] = useState<Lang>('js')
  const [code, setCode] = useState('')
  const [version, setVersion] = useState(0)
  const [results, setResults] = useState<(Outcome | 'running' | null)[]>(tests.map(() => null))
  const [phase, setPhase] = useState<'idle' | 'loading' | 'running'>('idle')
  const [open, setOpen] = useState(0)
  const [problem, setProblem] = useState('')
  const row = useRef<HTMLDivElement>(null)
  const run = useRef(0)

  const starter = (l: Lang) => starters?.[l] ?? STARTERS[l]
  const load = (l: Lang) => { setLang(l); setCode(read(`draft:${target.slug}:${l}`) || starter(l)); setVersion(v => v + 1); clear() }
  const clear = () => { run.current++; setResults(tests.map(() => null)); setPhase('idle'); setProblem('') }
  useEffect(() => {
    load(read('lang') === 'py' ? 'py' : 'js')
    setReady(true)
    return () => { run.current++ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target.slug])

  const passed = results.filter(r => r && r !== 'running' && r.status === 'pass').length
  const done = passed === tests.length

  const change = (text: string) => { setCode(text); save(`draft:${target.slug}:${lang}`, text); if (done) clear() }
  const start = async () => {
    if (phase !== 'idle') return
    const id = ++run.current
    setProblem('')
    setResults(tests.map(() => null))
    setPhase('loading')
    try {
      await warm(lang)
      if (id !== run.current) return
      setPhase('running')
      const outcomes: Outcome[] = []
      for (let i = 0; i < tests.length; i++) {
        setResults(tests.map((_, n) => outcomes[n] ?? (n === i ? 'running' : null)))
        const [outcome] = await Promise.all([runTest(lang, code, tests[i]), new Promise(r => setTimeout(r, 140))])
        if (id !== run.current) return
        outcomes.push(outcome)
      }
      setResults(outcomes)
      const bad = outcomes.findIndex(o => o.status !== 'pass')
      setOpen(bad < 0 ? 0 : bad)
      if (bad < 0) { markSolved(target.slug); if (row.current) burst(row.current) }
    } catch (error) {
      if (id === run.current) setProblem((error as Error).message)
    }
    if (id === run.current) setPhase('idle')
  }

  const shown = results[open]
  const outcome = shown && shown !== 'running' ? shown : null
  const clip = (text: string) => (text.length > 1500 ? `${text.slice(0, 1500)}\n… (shortened)` : text)
  return (
    <div className="play" style={{ '--c': target.color } as React.CSSProperties}>
      <div className="play-bar">
        <div className="segmented dark" role="group" aria-label="Language">
          {LANGS.map(([l, name]) => (
            <button key={l} type="button" aria-pressed={lang === l} onClick={() => { if (l !== lang) { save('lang', l); load(l) } }}>
              {lang === l && <motion.span layoutId={`lang-${target.slug}`} layoutDependency={lang} className="segment-bg" />}<span>{name}</span>
            </button>
          ))}
        </div>
        <button type="button" className="ghost" onClick={() => { save(`draft:${target.slug}:${lang}`, ''); load(lang) }}>Start over</button>
        <button type="button" className="run" onClick={start} disabled={!ready || phase !== 'idle'}>
          {phase === 'loading' ? (lang === 'py' ? 'Loading Python' : 'Starting') : phase === 'running' ? 'Running' : 'Run tests'}
          <kbd>Ctrl ↵</kbd>
        </button>
      </div>
      {ready ? <Editor key={`${lang}-${version}`} value={code} lang={lang} label={`Your solution in ${lang === 'js' ? 'JavaScript' : 'Python'}`} onChange={change} onRun={start} /> : <p className="editor-wait">Opening the editor</p>}
      <div className="tests" ref={row}>
        <div className="test-row" role="group" aria-label="Tests">
          {tests.map((t, i) => {
            const r = results[i]
            const status = r === 'running' ? 'running' : r?.status ?? 'idle'
            return (
              <motion.button key={t.name} type="button" className={`test ${status}`} aria-pressed={open === i} aria-label={`${t.name}: ${SAY[status]}`} title={t.name} onClick={() => setOpen(i)}
                animate={status === 'pass' ? { y: [-26, 0], scaleY: [1.1, 0.8, 1] } : status === 'idle' || status === 'running' ? { y: 0, x: 0, scaleY: 1 } : { x: [0, -7, 6, -4, 0] }}
                transition={{ duration: 0.38, ease: 'easeOut' }}>{MARK[status] || i + 1}</motion.button>
            )
          })}
          <p role="status">{problem || (phase === 'loading' && lang === 'py' ? 'The first run downloads Python, about 6 MB' : results.every(r => r && r !== 'running') ? `${passed} of ${tests.length} tests passed` : `${tests.length} tests`)}</p>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {done ? (
            <motion.div key="done" className="done" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              <h3>Solved. That is {target.points} points.</h3>
              <Submit repo={repo} target={target} file={`solution.${lang}`} code={code} taken={taken} />
            </motion.div>
          ) : (
            <motion.div key={open} className="case" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}>
              <h3>{tests[open].name}</h3>
              <div className="case-grid">
                <div><h4>Input</h4><pre tabIndex={0}>{clip(tests[open].input) || '(empty)'}</pre></div>
                <div><h4>Expected</h4><pre tabIndex={0}>{clip(tests[open].expected)}</pre></div>
                {outcome && <div className={outcome.status}><h4>Your output</h4><pre tabIndex={0}>{clip(outcome.out) || (outcome.error ? '' : '(nothing printed)')}{outcome.error && <em>{outcome.error}</em>}</pre></div>}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
