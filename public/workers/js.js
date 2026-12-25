// Runs JavaScript solutions with just enough of Node to read input and print output.
const show = v => (typeof v === 'string' ? v : typeof v === 'object' && v !== null ? JSON.stringify(v) : String(v))
const EXIT = Symbol('exit')

self.onmessage = async ({ data: { code, input } }) => {
  let out = ''
  const write = text => {
    out += text
    if (out.length > 1e6) throw new Error('Too much output')
  }
  const log = (...args) => write(`${args.map(show).join(' ')}\n`)
  const fs = { readFileSync: (_, options) => (options ? input : { toString: () => input }), writeSync: (_, text) => write(text) }
  const modules = { fs }
  const require = name => modules[name.replace(/^node:/, '')] ?? (() => { throw new Error(`"${name}" is not available in the browser. It works when you run the tests on your computer.`) })()
  const process = { stdout: { write }, argv: [], env: {}, exit: (exitCode = 0) => { throw { [EXIT]: true, exitCode } } }
  let error = null
  try {
    const AsyncFunction = (async () => {}).constructor
    await new AsyncFunction('require', 'process', 'console', code)(require, process, { log, info: log, error() {}, warn() {} })
  } catch (e) {
    if (!e?.[EXIT]) error = e instanceof Error ? `${e.name}: ${e.message}` : String(e)
    else if (e.exitCode) error = `Exited with code ${e.exitCode}`
  }
  self.postMessage({ type: 'done', out, error })
}
self.postMessage({ type: 'ready' })
