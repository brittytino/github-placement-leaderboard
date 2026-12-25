'use client'
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { read, save } from '@/lib/store'
import { Submit, type Target } from './Playground'

const Editor = dynamic(() => import('./Editor'), { ssr: false, loading: () => <p className="editor-wait">Opening the editor</p> })

/** For challenges that ask for one written file instead of a program. */
export default function Composer({ target, file, starter, repo, taken }: { target: Target; file: string; starter: string; repo: { url: string; branch: string }; taken: string[] }) {
  const key = `draft:${target.slug}:${file}`
  const [text, setText] = useState<string | null>(null)
  useEffect(() => setText(read(key) || starter), [key, starter])
  return (
    <div className="play" style={{ '--c': target.color } as React.CSSProperties}>
      <div className="play-bar"><b className="file">{file}</b></div>
      {text === null ? <p className="editor-wait">Opening the editor</p> : <Editor value={text} lang="text" label={file} onChange={v => { setText(v); save(key, v) }} />}
      <div className="tests"><div className="done"><h3>Happy with it? Send it in.</h3><Submit repo={repo} target={target} file={file} code={text ?? ''} taken={taken} /></div></div>
    </div>
  )
}
