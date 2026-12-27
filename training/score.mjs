import {chromium} from 'playwright-core'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
import {detect} from '../extension/detect.mjs'

const split=process.argv[2]||'dev'
const folder=resolve('extension')
const context=await chromium.launchPersistentContext('',{headless:true,channel:'chromium',
  args:['--disable-extensions-except='+folder,'--load-extension='+folder]})
try {
  const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker')
  const page=context.pages()[0]
  page.on('console',m=>console.log(m.text().slice(0,300)))
  page.on('pageerror',e=>console.log(e.message.slice(0,300)))
  await page.goto(new URL('panel.html',worker.url()).href)
  const run = texts=>page.evaluate(async texts=>{
    const {scan}=await import('./engine/client.mjs')
    const result=[]
    for(const t of texts) result.push(await scan(t,'balanced'))
    return result
  },texts)
  const sample=['Write a proposal for Ada Chen at MoonLake with a budget of $12,000.',
    'Send a note to zara akhtar at acme.', 'Deliver to 42 Elm Street, Portland, OR 97201.',
    'Can You Help', 'Write Code', 'my name is ali khan', 'My email is demo@example.org.']
  console.log(await run(sample))
  if(split!=='smoke'){
    const rows=JSON.parse(readFileSync('dist/'+split+'.json'))
    const hits=await run(rows.map(r=>r.text))
    for(const useModel of [false,true]){
      const counts={}
      for(const kind of ['PERSON','ADDRESS','ORG']) counts[kind]={gold:0,returned:0,exact:0,covered:0}
      rows.forEach(({text,gold},i)=>{
        const spans=detect(text,'','balanced',useModel?hits[i]:[])
        for(const s of spans) if(counts[s.kind]) counts[s.kind].returned++
        for(const s of gold){
          const c=counts[s.kind]
          c.gold++
          if(spans.some(p=>p.kind===s.kind&&p.start===s.start&&p.end===s.end)) c.exact++
          if(spans.some(p=>p.start<=s.start&&p.end>=s.end)) c.covered++
        }
      })
      console.log(split,useModel,counts)
    }
  }
} finally {await context.close()}

