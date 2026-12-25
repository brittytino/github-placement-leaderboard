// Self-host Python for the browser editor, so the site needs no third-party CDN.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const from = dirname(fileURLToPath(import.meta.resolve('pyodide')))
const to = join(import.meta.dirname, '../public/python')
mkdirSync(to, { recursive: true })
for (const file of ['pyodide.mjs', 'pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']) copyFileSync(join(from, file), join(to, file))
