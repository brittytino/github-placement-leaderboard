'use client'
import { useSyncExternalStore } from 'react'

// Drafts, username and progress stay in this browser.
const listeners = new Set<() => void>()
const memory = new Map<string, string>()

export function save(key: string, value: string) {
  memory.set(key, value)
  try { localStorage.setItem(`ck:${key}`, value) } catch { /* storage can be blocked; memory still works */ }
  listeners.forEach(l => l())
}
export function read(key: string) {
  if (memory.has(key)) return memory.get(key)!
  try { return localStorage.getItem(`ck:${key}`) ?? '' } catch { return '' }
}
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }
export const useStored = (key: string) => useSyncExternalStore(subscribe, () => read(key), () => '')
/** Challenges solved in this browser's playground. */
export const useSolvedHere = () => useStored('solved').split(',').filter(Boolean)
export const markSolved = (slug: string) => save('solved', [...new Set([...read('solved').split(',').filter(Boolean), slug])].join(','))
