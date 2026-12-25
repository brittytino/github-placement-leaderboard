'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function Header({ title, repoUrl, hasTeams }: { title: string; repoUrl: string; hasTeams: boolean }) {
  const path = usePathname()
  const links = [['/leaderboard', 'Leaderboard'], ['/challenges', 'Challenges'], ...(hasTeams ? [['/teams', 'Teams']] : []), ['/join', 'Join']]
  const toggle = () => {
    const root = document.documentElement
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark'
    root.dataset.theme = next
    try { localStorage.setItem('theme', next) } catch { /* storage can be blocked */ }
  }
  return (
    <header className="header">
      <div className="wrap header-row">
        <Link href="/" className="brand">{title}</Link>
        <nav aria-label="Main">
          {links.map(([href, label]) => (
            <Link key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>
        <div className="header-tools">
          <a href={repoUrl}>GitHub</a>
          <button type="button" className="icon-button" onClick={toggle} aria-label="Switch between light and dark">
            <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true"><circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M10 2.5a7.5 7.5 0 0 1 0 15z" fill="currentColor" /></svg>
          </button>
        </div>
      </div>
    </header>
  )
}
