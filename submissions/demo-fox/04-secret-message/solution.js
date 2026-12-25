const [k, text] = require('node:fs').readFileSync(0, 'utf8').split('\n')
const back = 26 - (Number(k) % 26)
console.log(text.replace(/[a-z]/gi, ch => {
  const base = ch < 'a' ? 65 : 97
  return String.fromCharCode(((ch.charCodeAt(0) - base + back) % 26) + base)
}))
