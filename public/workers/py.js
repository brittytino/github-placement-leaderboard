import { loadPyodide } from '../python/pyodide.mjs'

const RUN = `
import io, sys, traceback
def run(code, text):
    sys.stdin, sys.stdout = io.StringIO(text), io.StringIO()
    error = None
    try:
        exec(compile(code, "solution.py", "exec"), {"__name__": "__main__"})
    except SystemExit as e:
        if e.code not in (None, 0):
            error = f"Exited with code {e.code}"
    except BaseException as e:
        lines = traceback.format_exception(e)
        # Leave out the frames that belong to this runner.
        start = next((i for i, line in enumerate(lines) if 'File "solution.py"' in line), len(lines) - 1)
        error = "".join(lines[start:]).strip()
    out = sys.stdout.getvalue()
    sys.stdin, sys.stdout = sys.__stdin__, sys.__stdout__
    return out, error
run
`
try {
  const python = await loadPyodide({ indexURL: new URL('../python/', self.location.href).href })
  const run = python.runPython(RUN)
  self.onmessage = ({ data: { code, input } }) => {
    const result = run(code, input)
    const [out, error] = result.toJs()
    result.destroy()
    self.postMessage({ type: 'done', out, error: error ?? null })
  }
  self.postMessage({ type: 'ready' })
} catch (error) {
  self.postMessage({ type: 'failed', error: String(error) })
}
