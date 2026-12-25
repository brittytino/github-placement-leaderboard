// Shareable cards that participants can embed in a GitHub profile README.
const escape = text => String(text).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const clip = (text, max) => ([...text].length > max ? `${[...text].slice(0, max - 1).join('')}…` : text)
const SANS = "ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif"
const MONO = "ui-monospace,SFMono-Regular,Menlo,monospace"

export function participantCard({ person, config, total }) {
  const cells = Array.from({ length: Math.min(total, 24) }, (_, i) =>
    `<rect x="${24 + i * 13}" y="98" width="10" height="10" rx="2" fill="${i < person.solved ? config.accent : '#2b4a3d'}"/>`).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="130" viewBox="0 0 420 130" role="img" aria-label="${escape(`${person.name}: rank ${person.rank}, ${person.points} points in ${config.title}`)}">
<rect width="420" height="130" rx="10" fill="#10261d"/>
<text x="24" y="36" fill="#a9c2b6" font-family="${SANS}" font-size="13">${escape(clip(config.title, 34))}</text>
<text x="24" y="66" fill="#fff" font-family="${SANS}" font-size="22" font-weight="700">${escape(clip(person.name, 20))}</text>
<text x="24" y="86" fill="#a9c2b6" font-family="${SANS}" font-size="12">${person.solved} of ${total} solved</text>
${cells}
<text x="396" y="66" text-anchor="end" fill="${config.accent}" font-family="${MONO}" font-size="38" font-weight="700">#${person.rank}</text>
<text x="396" y="90" text-anchor="end" fill="#fff" font-family="${MONO}" font-size="15">${person.points} pts</text>
</svg>
`
}

export function leaderboardCard({ participants, config }) {
  const top = participants.slice(0, 5)
  const height = 62 + Math.max(top.length, 1) * 30 + 10
  const rows = top.map((p, i) => {
    const y = 78 + i * 30
    return `<text x="24" y="${y}" fill="${config.accent}" font-family="${MONO}" font-size="15" font-weight="700">${p.rank}</text>
<text x="56" y="${y}" fill="#fff" font-family="${SANS}" font-size="15">${escape(clip(p.name, 30))}</text>
<text x="436" y="${y}" text-anchor="end" fill="#fff" font-family="${MONO}" font-size="15">${p.points}</text>`
  }).join('\n') || `<text x="24" y="78" fill="#a9c2b6" font-family="${SANS}" font-size="15">No one is on the board yet</text>`
  return `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="${height}" viewBox="0 0 460 ${height}" role="img" aria-label="${escape(`${config.title} leaderboard`)}">
<rect width="460" height="${height}" rx="10" fill="#10261d"/>
<text x="24" y="36" fill="#fff" font-family="${SANS}" font-size="17" font-weight="700">${escape(clip(config.title, 40))}</text>
<rect x="24" y="48" width="412" height="1" fill="#2b4a3d"/>
${rows}
</svg>
`
}
