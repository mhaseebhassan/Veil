import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'

const folder=resolve(process.env.VEIL_EXTENSION||'extension')
const context=await chromium.launchPersistentContext('',{channel:'chromium',headless:true,
  args:['--disable-extensions-except='+folder,'--load-extension='+folder]})
context.setDefaultTimeout(8000)
try{
  const worker=context.serviceWorkers()[0]??await context.waitForEvent('serviceworker')
  const panel=context.pages()[0]
  await panel.goto(new URL('panel.html',worker.url()).href)
  const chat=await context.newPage()
  chat.on('pageerror',e=>console.log(e.message))
  await chat.route('**/*',r=>r.fulfill({contentType:'text/html',body:
    '<article data-message-author-role="assistant" style="height:300px"></article><div contenteditable="true" id="prompt-textarea" style="height:50px"></div><button data-testid="send-button">Send</button>'}))
  await chat.goto('https://chatgpt.com/')
  await chat.evaluate(()=>{
    window.sent=[]
    document.querySelector('button').onclick=()=>{
      const field=document.querySelector('#prompt-textarea')
      window.sent.push(field.innerText)
      document.querySelector('article').textContent=field.innerText
      field.textContent=''
    }
  })
  const field=chat.locator('#prompt-textarea')
  const control=chat.locator('[data-veil-control]')
  await control.waitFor()
  const press=async offset=>{
    const box=await control.boundingBox()
    await chat.mouse.click(box.x+(offset < 0 ? box.width+offset : offset),box.y+16)
  }
  const text='my name is zara akhtar'
  await field.fill(text)
  await press(32)
  await chat.waitForFunction(()=>document.querySelector('#prompt-textarea').innerText.includes('[Chat Person A]'))
  assert.equal(await chat.evaluate(()=>window.sent.length),0)
  await chat.locator('button').click()
  await panel.waitForFunction(()=>document.querySelector('#provider').textContent==='ChatGPT')
  await panel.evaluate(()=>document.querySelector('#read').click())
  await panel.waitForFunction(t=>document.querySelector('#result').textContent===t,text)
  await press(-54)
  await field.fill(text)
  await field.press('Enter')
  await chat.waitForFunction(()=>window.sent.length===2)
  assert.doesNotMatch(await chat.evaluate(()=>window.sent.join(' ')),/zara/)
  await field.fill('password=example')
  await chat.locator('button').click()
  await new Promise(r=>setTimeout(r,800))
  assert.equal(await chat.evaluate(()=>window.sent.length),2)
  await field.fill(text)
  await field.press('Enter')
  await field.fill('edited immediately')
  await new Promise(r=>setTimeout(r,800))
  assert.equal(await chat.evaluate(()=>window.sent.length),2)
  console.log('Native masking, panel restoration, guarded Enter, secret and edit checks passed')
}catch(e){
  await context.pages().at(-1).screenshot({path:'dist/inline-error.png'})
  throw e
}finally{await context.close()}


