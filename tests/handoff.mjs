import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {readFileSync} from 'node:fs'
const folder=resolve(process.env.VEIL_EXTENSION||'extension')
const manifest=JSON.parse(readFileSync(resolve(folder,'manifest.json')))
const url=manifest.content_scripts[1].matches.at(-1).slice(0,-1)
const context=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,
  args:['--disable-extensions-except='+folder,'--load-extension='+folder]})
context.setDefaultTimeout(15000)
try{
  const page=context.pages()[0]
  await context.route('**/*',r=>{
    const target=r.request().url()
    if(target.startsWith(url))return r.fulfill({path:resolve('dist/site',target.slice(url.length)||'index.html')})
    if(target.startsWith('https://chatgpt.com/'))return r.fulfill({contentType:'text/html',body:
      '<div id="prompt-textarea" style="height:50px" contenteditable="true"></div>'})
    return r.abort()
  })
  await page.goto(url)
  await page.click('#example')
  await page.waitForSelector('#open:enabled')
  assert.equal(await page.innerText('#open'),'Open draft ↗')
  const prompt=await page.inputValue('#input')
  const masked=await page.textContent('#preview')
  const next=context.waitForEvent('page')
  await page.click('#open')
  const chat=await next
  await chat.bringToFront()
  await chat.goto('https://chatgpt.com/')
  await chat.waitForFunction(()=>document.querySelector('#prompt-textarea')?.innerText.includes('[Person A]'))
  assert.equal(await chat.innerText('#prompt-textarea'),masked)
  assert.equal(chat.url(),'https://chatgpt.com/')
  await page.click('#restoreTab')
  await page.fill('#reply',masked)
  assert.equal(await page.textContent('#result'),prompt)
  console.log('Handoff passed without clipboard, URL text or auto-submit')
}catch(e){ console.log(await context.pages()[0].innerText('#feedback'),context.pages().map(p=>p.url()));throw e }finally{await context.close()}





