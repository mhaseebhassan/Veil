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
  const index = parseInt(hash(text).slice(0,8),16)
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
  const contexts = ['Contact @ at our office.', 'Schedule a call with @ at CloudBank.', 'Write to @ and copy her team.', 'Please ask @ for an update.', 'Could you introduce @?', 'The applicant @ has a question.', 'My colleague @ joined yesterday.', 'Summarize this for @ in two lines.', 'Message @ about our project.', 'Hi @, please review this.', 'CC @ and the others.', 'My client is @.', 'Talk to @ regarding this.', 'Send a proposal to @ at the company.']
  augment(contexts[index % contexts.length], person, 'PERSON')
  const roads = ['St','Road','Lane','Avenue','Drive','Street','Blvd','Way','Rd','Court']
  const road = (index % 9801 + 1) + ' ' + ['Silver','King','Ash','River Bend','Green','West Oak','Stone','Maple'][index%8] + ' ' + roads[Math.floor(index/13)%roads.length]
  const streets = ['Send it to @', 'my home is @.', 'Ship to @ today.', 'Where is @?', 'Directions to @ please.', 'I moved to @ last year.', 'New address: @', 'Deliver to @.']
  augment(streets[Math.floor(index/7)%streets.length], road + (index%3 ? '' : ', Denver, CO 80202'), 'ADDRESS')
  if (address) {
    const lines = ['Ship it to @.', 'My address is @', 'Please deliver to @ tomorrow.', 'Address: @', 'I live at @.']
    augment(lines[index % lines.length],text.slice(address.start,address.end).replace(/\s+/g,' '),'ADDRESS')
  }
}
const subjects = ['Hello World','New York','Google Chrome','Visual Studio Code','Machine Learning','Design Thinking','Python','JavaScript','SQL','World War Two','Open Source','Artificial Intelligence','Data Science','Windows','Project Management','Natural Language Processing','GitHub','Google Docs','React Native','Markdown','Los Angeles','April','Paris','HTML','North America','United States','the team','the office','our manager','the client','this topic','the following','my account','my budget','request headers','Python lists']
for (const task of ['Explain @', 'Tell me about @.', 'Can you summarize @?', 'What is @?', 'Write code for @.', 'Make a guide to @', 'Reply to @', 'Email @.', 'Help with @ please.', 'Review @ for me.', 'I work with @.', 'Draft a report on @.', 'Give me tips for @.', 'Write to @ today.', 'Show me @', 'Compare @ with this.','How can I use @?', 'Is @ safe?', '@']) {
  for (const topic of subjects) splits.train.push({text:task.replace('@',topic),gold:[]})
}
// The original corpus does not label employers. Use fictional businesses
// and disjoint word stems for training and an independent challenge set.
for (const split of ['train','workplace']) {
  const train=split==='train'
  const rows=train?splits.train:(splits.workplace=[])
  const prefixes=train?['Delta','River','Maple','Ash','Red','Sun','Sky','Blue','Port','Clear','Oak','Swift','Stone','Ice','Hill','Bridge','Iron','Loop','Sand','Glow']:['Slate','Kite','Frost','Lake','Pine']
  const tails=train?['byte','line','mark','bank','media','craft','grid','base','fly','pay','beam','works','logic','desk','flow','soft','point','space','port','ware']:['board','field','ship','tech']
  const patterns=train?['i work at @','do you work for @ now?', 'our employer is @.', 'why did you join @?', 'i am employed by @', 'she works at @ as an engineer.', 'Apply to @ for me.', 'My company is @.', 'My manager at @ called.', 'He joined @ last month.', 'my role at @ is changing', 'My team works for @ in town.', 'Get a job at @', 'I got an offer from @', 'I left @ in March.', 'I am the founder of @.']:['where is your office at @?', 'does he work at @ these days?', 'the founder of @ agreed', 'is @ hiring?', 'she started working for @ recently']
  let k=0
  for (const a of prefixes) for (const b of tails) for(let j=0;j<(train?6:5);j++) {
    const org=j%2?(a+b).toLowerCase():a+b
    const [left,right]=patterns[train?(k*7+j*3)%patterns.length:j].split('@')
    const text=left+org+right
    rows.push({text,gold:[{start:left.length,end:left.length+org.length,kind:'ORG'}]})
    k++
  }
  if(train) for(const who of ['i','they','we','you','my friends','my teammates']){
    for (const place of ['home','night','the office','a school','a hospital','the library','the shop','the moment','the same time','noon','a cafe','the weekend','the airport','a bank','the university','this company','your company','a startup','a store']){
      rows.push({text:who+' work at '+place,gold:[]})
    }
  }
}
for (const [name,rows] of Object.entries(splits)) {
  writeFileSync('dist/' + name + '.json',JSON.stringify(rows))
  console.log(name, rows.length, 'windows and prompts,', rows.flatMap(r => r.gold).length, 'labels')
}


