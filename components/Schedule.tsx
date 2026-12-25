'use client'
import { useEffect, useState } from 'react'

// Worked out in the browser, so a site built last week still shows the right status today.
export default function Schedule({ opens, due }: { opens: string | null; due: string | null }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => setNow(Date.now()), [])
  if (!opens && !due) return <span>Open any time</span>
  const show = (date: string) => new Date(date).toLocaleDateString('en', { day: 'numeric', month: 'short', timeZone: 'UTC' })
  const end = due ? Date.parse(due.length === 10 ? `${due}T23:59:59.999Z` : due) : Infinity
  if (now !== null && opens && now < Date.parse(opens)) return <span>Opens {show(opens)}</span>
  if (now !== null && now > end) return <span>Was due {show(due!)}</span>
  return <span>{due ? `Due ${show(due)}` : 'Open now'}</span>
}
