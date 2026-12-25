const [k, ...lines] = require('node:fs').readFileSync(0, 'utf8').split('\n')
const counts = new Map()
for (const word of lines.join('\n').toLowerCase().match(/[a-z]+/g) ?? []) {
  counts.set(word, (counts.get(word) ?? 0) + 1)
}
[...counts]
  .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))
  .slice(0, Number(k))
  .forEach(([word, count]) => console.log(word, count))
