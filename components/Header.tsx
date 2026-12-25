'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'motion/react'

export default function Header({ title, repoUrl, hasTeams }: { title: string; repoUrl: string; hasTeams: boolean }) {
  const path = usePathname()
  const links = [['/challenges', 'Challenges'], ['/leaderboard', 'Leaderboard'], ...(hasTeams ? [['/teams', 'Teams']] : []), ['/join', 'Join']]
  const toggle = () => {
    const root = document.documentElement
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
    const apply = () => {
      root.dataset.theme = next
      try { localStorage.setItem('theme', next) } catch { /* storage can be blocked */ }
    }
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(apply)
    else apply()
  }
  return (
    <header className="header">
      <Link href="/" className="brand"><span className="logo" aria-hidden="true"><i /><i /><i /></span><span>{title}</span></Link>
      <nav aria-label="Main">
        {links.map(([href, label]) => {
          const active = path.startsWith(href)
          return <Link key={href} href={href} aria-current={active ? 'page' : undefined}>{active && <motion.span layoutId="nav" layoutDependency={path} className="nav-bg" />}<span>{label}</span></Link>
        })}
      </nav>
      <div className="header-tools">
        <a href={repoUrl}>GitHub</a>
        <button type="button" className="icon-button" onClick={toggle} aria-label="Switch between light and dark">
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M10 2.5a7.5 7.5 0 0 1 0 15z" fill="currentColor" /></svg>
        </button>
      </div>
    </header>
  )
}
