import '@fontsource-variable/unbounded'
import '@fontsource-variable/onest'
import '@fontsource-variable/jetbrains-mono'
import './globals.css'
import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import Header from '@/components/Header'
import { MotionRoot } from '@/components/Motion'
import { basePath, site, siteUrl } from '@/lib/site'

const { title, tagline, accent } = site.config
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: title, template: `%s · ${title}` },
  description: tagline,
  icons: { icon: `${basePath}/icon.svg` },
}

const theme = `try{var t=localStorage.getItem('theme')}catch(e){}document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')`

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning style={{ '--accent': accent } as CSSProperties}>
      <head><script dangerouslySetInnerHTML={{ __html: theme }} /></head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <MotionRoot>
        <Header title={title} repoUrl={site.repo.url} hasTeams={site.teams.length > 0} />
        <main id="main">{children}</main>
        </MotionRoot>
        <footer className="footer"><div className="wrap">
          <p>Built with <a href="https://github.com/brittytino/github-placement-leaderboard">ChallengeKit</a>, free and open source.</p>
          <p><a href={`${basePath}/api/leaderboard.json`}>Leaderboard as JSON</a></p>
        </div></footer>
      </body>
    </html>
  )
}
