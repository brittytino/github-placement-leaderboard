// Shareable cards that participants can embed in a GitHub profile README.
import { colorOf } from './shared.mjs'

const escape = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const clip = (text, max) => ([...text].length > max ? `${[...text].slice(0, max - 1).join('')}…` : text)
const SANS = "ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif"
const INK = '#141317', SOFT = '#a5a2ae'

/** The person's tower on its side: one block per challenge, as wide as the points it earned. */
function blocks(person, challenges, { x, y, width, height, max }) {
  let at = x
  return challenges.map((c, i) => {
    const points = person.entries.find(e => e.slug === c.slug)?.points ?? 0
    if (!points) return ''
    const w = (points / max) * width
    const rect = `<rect x="${at.toFixed(1)}" y="${y}" width="${Math.max(w - 2, 1).toFixed(1)}" height="${height}" rx="3" fill="${colorOf(i)}"/>`
    at += w
    return rect
  }).join('')
}

export function participantCard({ person, config, challenges }) {
  const max = Math.max(person.points, challenges.reduce((sum, c) => sum + c.points, 0), 1)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="140" viewBox="0 0 420 140" role="img" aria-label="${escape(`${person.name}: rank ${person.rank}, ${person.points} points in ${config.title}`)}">
<rect width="420" height="140" rx="16" fill="${INK}"/>
<text x="24" y="36" fill="${SOFT}" font-family="${SANS}" font-size="13">${escape(clip(config.title, 34))}</text>
<text x="24" y="66" fill="#fff" font-family="${SANS}" font-size="23" font-weight="800">${escape(clip(person.name, 20))}</text>
<text x="396" y="62" text-anchor="end" fill="#fff" font-family="${SANS}" font-size="38" font-weight="800">#${person.rank}</text>
<text x="24" y="90" fill="${SOFT}" font-family="${SANS}" font-size="13">${person.solved} of ${challenges.length} solved</text>
<text x="396" y="90" text-anchor="end" fill="${SOFT}" font-family="${SANS}" font-size="13">${person.points} points</text>
<rect x="24" y="104" width="372" height="14" rx="3" fill="#2a2830"/>
${blocks(person, challenges, { x: 24, y: 104, width: 372, height: 14, max })}
</svg>
`
}

export function leaderboardCard({ participants, config, challenges }) {
  const top = participants.slice(0, 5)
  const height = 66 + Math.max(top.length, 1) * 36
  const max = Math.max(top[0]?.points ?? 0, 1)
  const rows = top.map((p, i) => {
    const y = 80 + i * 36
    return `<text x="24" y="${y}" fill="${SOFT}" font-family="${SANS}" font-size="15" font-weight="700">${p.rank}</text>
<text x="50" y="${y}" fill="#fff" font-family="${SANS}" font-size="15" font-weight="600">${escape(clip(p.name, 18))}</text>
${blocks(p, challenges, { x: 200, y: y - 13, width: 190, height: 16, max })}
<text x="436" y="${y}" text-anchor="end" fill="#fff" font-family="${SANS}" font-size="15" font-weight="700">${p.points}</text>`
  }).join('\n') || `<text x="24" y="80" fill="${SOFT}" font-family="${SANS}" font-size="15">No one is on the board yet</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="${height}" viewBox="0 0 460 ${height}" role="img" aria-label="${escape(`${config.title} leaderboard`)}">
<rect width="460" height="${height}" rx="16" fill="${INK}"/>
<text x="24" y="38" fill="#fff" font-family="${SANS}" font-size="18" font-weight="800">${escape(clip(config.title, 40))}</text>
${rows}
</svg>
`
}
