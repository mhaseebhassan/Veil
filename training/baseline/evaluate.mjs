import {readFileSync} from 'node:fs'
import {detect} from '../../extension/detect.mjs'
import {predict} from './tagger.mjs'
import weights from '../../dist/weights.mjs'
const split = process.argv[2] || 'dev'
const rows = JSON.parse(readFileSync('dist/'+split+'.json'))
const levels = [0,.35,.55,.75,.9]
const data = []
for (const {text,gold} of rows) {
  const base = detect(text,'','balanced')
  data.push({text,gold,base})
}
for (const threshold of levels) {
  const counts = {}
  for (const kind of ['PERSON','ADDRESS']) counts[kind] = {gold:0,returned:0,exact:0,covered:0}
  for (const {text,gold,base} of data) {
    const extra = threshold ? predict(text,weights,threshold) : []
    const spans=[]
    for (const hit of [...base,...extra].sort((a,b)=>a.start-b.start || b.end-a.end)) {
      const last=spans.at(-1)
      if (!last || last.end<=hit.start) spans.push({...hit})
      else last.end=Math.max(last.end,hit.end)
    }
    for (const s of spans) if (counts[s.kind]) counts[s.kind].returned++
    for (const s of gold) {
      const c=counts[s.kind]
      c.gold++
      if (spans.some(p => p.kind===s.kind && p.start===s.start && p.end===s.end)) c.exact++
      if (spans.some(p => p.start<=s.start && p.end>=s.end)) c.covered++
    }
  }
  console.log(threshold,JSON.stringify(counts))
}
for(const text of ['Write a proposal for Muhammad Haseeb at VentureFit for $500.', 'Create a Python script using Visual Studio Code.', 'Reply to Maira Qureshi about her promotion.', 'Give me a recipe for Chicken Tikka Masala.', 'Deliver to 123 Maple Street, Boston, MA 02110.', 'What is the capital of France?', 'Summarize the Design Thinking Process.', 'Open the Settings menu in Google Chrome.', 'Please call Kiran Abbasi.'])console.log(text, predict(text,weights).map(s=>text.slice(s.start,s.end)))

