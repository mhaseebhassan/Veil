import {createHash} from 'node:crypto'
import {readFileSync, writeFileSync} from 'node:fs'

const input = readFileSync('dist/mixtral-8x7b-v1.json')
const hash = data => createHash('sha256').update(data).digest('hex')
if (hash(input) !== 'a42fc6d5f941960e3d22efd50bd35ca9c2e05405229d42a23086cc034a63540e') throw Error('Unexpected source version')
const sources = JSON.parse(input)
const splits = {train:[], dev:[], test:[]}
const types = {NAME_STUDENT:'PERSON', STREET_ADDRESS:'ADDRESS'}
const seen = new Set()

for (const {tokens, labels, full_text, trailing_whitespace} of sources) {
  let text = ''
  const spans = []
  for (const [i,word] of tokens.entries()) {
    const kind = types[labels[i].slice(2)]
    const end = text.length + word.length
    if (kind && labels[i].startsWith('B-')) spans.push({kind,start:text.length,end})
    else if (kind && spans.at(-1)?.kind === kind) spans.at(-1).end = end
    text += word + (trailing_whitespace[i] ? ' ' : '')
  }
  if (text !== full_text || tokens.length !== labels.length) throw Error('Bad offsets')
  const first = spans.find(s => s.kind === 'PERSON')
  if (!first) continue
  const key = text.slice(first.start, first.end).toLowerCase().replace(/[^\p{L}]/gu,'')
  const bucket = parseInt(hash(key).slice(0,8),16) % 10
  const split = bucket === 0 ? 'test' : bucket === 1 ? 'dev' : 'train'
  // Take both contact-rich openings and ordinary prose. Never bisect a label.
  for (const [start,stop] of [[0,440],[900,1190],[Math.max(1190,text.length-220),text.length]]) {
    if (start >= text.length) continue
    let end = Math.min(text.length,stop)
    while (end < text.length && !/\s/.test(text[end])) end++
    if (spans.some(s => (s.start < start && s.end > start) || (s.start < end && s.end > end))) continue
    const sample = text.slice(start,end)
    if (seen.has(sample) || !sample.trim()) continue
    seen.add(sample)
    const gold = spans.filter(s => s.start >= start && s.end <= end)
      .map(s => ({kind:s.kind,start:s.start-start,end:s.end-start}))
    splits[split].push({text:sample,gold})
  }
  if (split !== 'train') continue
  const person = text.slice(first.start,first.end)
  const address = spans.find(s => s.kind === 'ADDRESS')
  const index = splits.train.length
  function augment(pattern, value, kind) {
    const [left,right] = pattern.split('@')
    const phrase = left + value + right
    if (seen.has(phrase)) return
    seen.add(phrase)
    splits.train.push({text:phrase,gold:[{kind,start:left.length,end:left.length+value.length}]})
  }
  const tasks = ['Send @ a short note.', 'Write a letter for @ about this.', 'My name is @.', 'Call @ tomorrow.',
    'Can you ask @ to review?', 'Contact: @', 'I work with @ on this.', 'Email @ about the meeting.',
    'Client @ wants a refund.', 'Dear @, thank you.', 'Please introduce @ to the team.', 'Manager: @',
    'Draft a message to @', 'Reply to @ today.', 'The customer is @ from our office.']
  augment(tasks[index % tasks.length],person,'PERSON')
  if (address) {
    const lines = ['Ship it to @.', 'My address is @', 'Please deliver to @ tomorrow.', 'Address: @', 'I live at @.']
    augment(lines[index % lines.length],text.slice(address.start,address.end).replace(/\s+/g,' '),'ADDRESS')
  }
}
for (const [name,rows] of Object.entries(splits)) {
  writeFileSync('dist/' + name + '.json',JSON.stringify(rows))
  console.log(name, rows.length, 'windows and prompts,', rows.flatMap(r => r.gold).length, 'labels')
}
