// Runs solutions in a Web Worker, so an endless loop can be stopped without freezing the page.
import { normalize } from '@/cli/shared.mjs'
import type { Test } from './site'

export type Lang = 'js' | 'py'
export type Outcome = { status: 'pass' | 'fail' | 'error' | 'timeout'; out: string; error: string | null }

const LIMIT = 10_000
const workers: Partial<Record<Lang, Promise<Worker>>> = {}

export function warm(lang: Lang) {
  return (workers[lang] ??= new Promise<Worker>((resolve, reject) => {
    const worker = new Worker(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/workers/${lang}.js`, { type: 'module' })
    const fail = (message: string) => { delete workers[lang]; worker.terminate(); reject(new Error(message)) }
    worker.onmessage = ({ data }) => (data.type === 'ready' ? resolve(worker) : fail(data.error))
    worker.onerror = () => fail('Could not start. Check your connection and try again.')
  }))
}

export async function runTest(lang: Lang, code: string, test: Test): Promise<Outcome> {
  const worker = await warm(lang)
  return new Promise(resolve => {
    const timer = setTimeout(() => {
      worker.terminate()
      delete workers[lang]
      resolve({ status: 'timeout', out: '', error: 'Stopped after 10 seconds. Look for a loop that never ends.' })
    }, LIMIT)
    worker.onmessage = ({ data }) => {
      clearTimeout(timer)
      const right = normalize(data.out) === normalize(test.expected)
      resolve({ status: data.error ? 'error' : right ? 'pass' : 'fail', out: data.out, error: data.error })
    }
    worker.postMessage({ code, input: test.input })
  })
}
