import { readFileSync } from 'node:fs'

const closes: Record<string, string> = { ')': '(', ']': '[', '}': '{' }
const stack: string[] = []
let ok = true
for (const ch of readFileSync(0, 'utf8')) {
  if ('([{'.includes(ch)) stack.push(ch)
  else if (ch in closes && stack.pop() !== closes[ch]) ok = false
}
console.log(ok && !stack.length ? 'yes' : 'no')
