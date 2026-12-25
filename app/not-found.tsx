import Link from 'next/link'

export default function NotFound() {
  return <div className="wrap page"><h1>Page not found</h1><p className="lead">That participant or challenge is not here. Try the <Link href="/leaderboard">leaderboard</Link>.</p></div>
}
