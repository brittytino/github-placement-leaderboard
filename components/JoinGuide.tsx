'use client'
import Link from 'next/link'
import { useState } from 'react'
import { save, useStored } from '@/lib/store'
import Copy from './Copy'

type Props = { repo: { slug: string; url: string; branch: string }; first: { slug: string; title: string } | null; teams: { id: string; name: string }[] }

export default function JoinGuide({ repo, first, teams }: Props) {
  const login = useStored('login')
  const [team, setTeam] = useState('')
  const clean = login.trim().replace(/^@/, '').toLowerCase()
  const valid = /^[a-z0-9](?:[a-z0-9-]{0,38})$/.test(clean)
  const user = valid ? clean : 'your-username'
  const slug = first?.slug ?? '01-challenge'
  const profile = `${JSON.stringify({ name: login.trim().replace(/^@/, '') || user, bio: '', ...(team && { team }) }, null, 2)}\n`
  const create = `${repo.url}/new/${repo.branch}?${new URLSearchParams({ filename: `submissions/${user}/profile.json`, value: profile })}`
  return (
    <>
      <div className="filters join-fields">
        <label>Your GitHub username<input value={login} onChange={e => save('login', e.target.value)} placeholder="your-username" autoCapitalize="none" autoComplete="username" spellCheck={false} aria-describedby="login-help" /></label>
        {teams.length > 0 && <label>Team<select value={team} onChange={e => setTeam(e.target.value)}><option value="">No team</option>{teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
      </div>
      <p id="login-help" className="help" role="status">{clean && !valid ? 'That is not a valid GitHub username.' : 'Used to fill in the steps below. It stays in your browser.'}</p>

      <section className="way">
        <h2>In your browser</h2>
        <p>Nothing to install. <Link href="/challenges">Pick a challenge</Link>, solve it in the editor and submit from there. A profile is optional, and lets you choose a team and write a line about yourself. GitHub makes a fork for you and offers the pull request.</p>
        {valid
          ? <a className="button" href={create} target="_blank" rel="noreferrer">Create my profile on GitHub</a>
          : <button type="button" className="button" disabled>Create my profile on GitHub</button>}
      </section>

      <section className="way">
        <h2>On your computer</h2>
        <p>Best for languages other than JavaScript and Python, or for working in your own editor. You need Git and Node.js 22.18 or newer, but nothing to install from npm.</p>
        <ol className="steps">
          <li><p><a href={`${repo.url}/fork`}>Fork the repository</a>, then clone your fork.</p><Copy text={`git clone https://github.com/${user}/${repo.slug.split('/')[1]}.git\ncd ${repo.slug.split('/')[1]}\ngit switch -c ${slug}`} /></li>
          <li><p>Create your profile{first && <> and start on <Link href={`/challenges/${first.slug}`}>{first.title}</Link></>}.</p><Copy text={`node ck.mjs join ${user}${team ? ` --team ${team}` : ''}\nnode ck.mjs start ${user} ${slug}`} /></li>
          <li><p>Write your solution, then check it. These are the same tests your pull request runs.</p><Copy text={`node ck.mjs test ${user} ${slug}`} /></li>
          <li><p>Push your branch and open a pull request. You are on the board once it is merged.</p><Copy text={`git add submissions/${user}\ngit commit -m "Solve ${slug}"\ngit push -u origin ${slug}`} /></li>
        </ol>
      </section>
    </>
  )
}
