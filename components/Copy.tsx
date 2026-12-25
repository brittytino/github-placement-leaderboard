'use client'
import { useState } from 'react'

export default function Copy({ text }: { text: string }) {
  const [state, setState] = useState('Copy')
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setState('Copied') } catch { setState('Select and copy') }
    setTimeout(() => setState('Copy'), 2000)
  }
  return (
    <div className="copy">
      <pre tabIndex={0}><code>{text}</code></pre>
      <button type="button" onClick={copy}><span aria-live="polite">{state}</span></button>
    </div>
  )
}
