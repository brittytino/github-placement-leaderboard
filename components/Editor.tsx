'use client'
import { javascript } from '@codemirror/lang-javascript'
import { python } from '@codemirror/lang-python'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { Prec } from '@codemirror/state'
import { keymap } from '@codemirror/view'
import { tags as t } from '@lezer/highlight'
import { EditorView, basicSetup } from 'codemirror'
import { useEffect, useRef } from 'react'

const colors = HighlightStyle.define([
  { tag: [t.keyword, t.operatorKeyword, t.controlKeyword], color: '#ff86c3' },
  { tag: [t.string, t.special(t.string)], color: '#c4e03a' },
  { tag: [t.number, t.bool, t.null], color: '#ff9d3c' },
  { tag: [t.comment], color: '#8f8b9c', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#6fbaff' },
  { tag: [t.className, t.typeName, t.definition(t.variableName)], color: '#ffd166' },
])
const theme = EditorView.theme({
  '&': { height: '100%', backgroundColor: 'transparent', color: '#f3f1f7', fontSize: '0.9375rem' },
  '.cm-scroller': { fontFamily: 'var(--mono)', lineHeight: '1.65', overflow: 'auto' },
  '.cm-content': { padding: '1rem 0', caretColor: '#fff' },
  '.cm-gutters': { backgroundColor: 'transparent', color: '#85818f', border: 0, paddingLeft: '0.4rem' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: '#ffffff0a' },
  '&.cm-focused': { outline: 'none' },
  '.cm-cursor': { borderLeftWidth: '2px' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: '#5a4f86 !important' },
  '.cm-matchingBracket': { backgroundColor: '#ffffff24 !important' },
  '.cm-tooltip': { backgroundColor: '#2a2830', border: '1px solid #45414f', color: '#f3f1f7' },
}, { dark: true })

/** Remount with a new key to load different text. */
export default function Editor({ value, lang, label, onChange, onRun }: { value: string; lang: 'js' | 'py' | 'text'; label: string; onChange: (text: string) => void; onRun?: () => void }) {
  const host = useRef<HTMLDivElement>(null)
  const latest = useRef({ onChange, onRun })
  useEffect(() => { latest.current = { onChange, onRun } })
  useEffect(() => {
    const view = new EditorView({
      doc: value, parent: host.current!,
      extensions: [
        Prec.highest(keymap.of([{ key: 'Mod-Enter', run: () => { latest.current.onRun?.(); return true } }])),
        basicSetup, theme, syntaxHighlighting(colors), lang === 'js' ? javascript() : lang === 'py' ? python() : EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': label }),
        EditorView.updateListener.of(u => { if (u.docChanged) latest.current.onChange(u.state.doc.toString()) }),
      ],
    })
    return () => view.destroy()
    // The editor owns its text after mounting.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return <div className="editor" ref={host} />
}
