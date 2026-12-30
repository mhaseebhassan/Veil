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
  const fixtures = new Map([
    ['gemini.google.com', 'gemini.html'],
    ['claude.ai', 'claude.html'],
    ['chatgpt.com', 'chatgpt.html']
  ])
  await chat.route('**/*',route => {
    const url = new URL(route.request().url())
    if (url.protocol === 'chrome-extension:') return route.continue()
    if (url.href === 'https://chatgpt.com/') {
      return route.fulfill({contentType:'text/html',body:
        '<article data-message-author-role="assistant" style="height:300px"></article><div contenteditable="true" id="prompt-textarea" style="height:50px"></div><button data-testid="send-button">Send</button>'})
    }
    const fixture = fixtures.get(url.hostname)
    if (!fixture) return route.abort()
    return route.fulfill({path:resolve('tests/fixtures',fixture)})
  })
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
  const devtools = await context.newCDPSession(chat)
  async function shadowClick(selector) {
    const {root} = await devtools.send('DOM.getDocument',{depth:-1,pierce:true})
    const find = node => node.attributes?.includes('data-veil-control') ? node :
      (node.children ?? []).map(find).find(Boolean)
    const shadow = find(root)?.shadowRoots?.[0]
    if (!shadow) throw Error('Veil toolbar is unavailable')
    const {nodeId} = await devtools.send('DOM.querySelector',{nodeId:shadow.nodeId,selector})
    if (!nodeId) return false
    const {model} = await devtools.send('DOM.getBoxModel',{nodeId}).catch(()=>({}))
    if (!model) return false
    const [x1,y1,,,x2,y2] = model.border
    await chat.mouse.click((x1+x2)/2,(y1+y2)/2)
    return true
  }
  await control.waitFor()
  const press=async offset=>{
    const box=await control.boundingBox()
    const editor = await chat.locator('[contenteditable=true]').boundingBox()
    // The closed shadow root anchors the control row next to the editor.
    const controlY = box.y < editor.y ? box.y+box.height-20 : box.y+20
    await chat.mouse.click(box.x+(offset < 0 ? box.width+offset : offset),controlY)
  }
  await chat.setViewportSize({width:300,height:640})
  await chat.waitForFunction(() => document.querySelector('[data-veil-control]').getBoundingClientRect().right <= innerWidth)
  const full = await control.boundingBox()
  assert.ok(full.x >= 0 && full.x+full.width <= 300 && full.height <= 48,
    'Veil should fit in one row at 300 px. Bounds: ' + JSON.stringify(full))
  await press(-16)
  assert.ok((await control.boundingBox()).width < 48)
  await press(16)
  assert.equal((await control.boundingBox()).width,full.width)
  const text='my name is zara akhtar'
  await field.fill(text)
  await press(32)
  await chat.waitForFunction(()=>document.querySelector('#prompt-textarea').innerText.includes('[Chat Person A]'))
  const masked = await field.innerText()
  await press(32)
  assert.equal(await field.innerText(),masked)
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
  await field.fill(text)
  await field.press('Enter')
  await chat.evaluate(() => {
    history.pushState({}, '', '/c/other')
    history.pushState({}, '', '/')
  })
  await new Promise(resolve=>setTimeout(resolve,500))
  assert.equal(await chat.evaluate(()=>window.sent.length),2,'Changing chats must cancel even when the user returns.')

  for (const host of fixtures.keys()) {
    await chat.goto('https://' + host + (host === 'chatgpt.com' ? '/new' : '/test'))
    await control.waitFor()
    const editor = chat.getByRole('textbox')
    await chat.evaluate(() => {
      window.sent = []
      document.querySelector('button').onclick = () => {
        window.sent.push(document.querySelector('[contenteditable]').innerText)
      }
    })
    if (host === 'chatgpt.com') {
      const draft='Contact demo@example.org about $500.'
      await editor.fill(draft)
      await shadowClick('.review')
      let found = false
      for (let attempt = 0; attempt < 40 && !found; attempt++) {
        found = await shadowClick('.findings li:nth-child(2) input')
        if (!found) await new Promise(resolve=>setTimeout(resolve,100))
      }
      assert.ok(found,'Review should list both details')
      assert.equal(await shadowClick('.findings .apply'),true)
      await chat.waitForFunction(()=>document.querySelector('[contenteditable]').innerText.includes('[Chat Email A]'))
      assert.match(await editor.innerText(),/\$500/)
      assert.equal(await shadowClick('.findings .undo'),true)
      await chat.waitForFunction(value=>document.querySelector('[contenteditable]').innerText===value,draft)
      await shadowClick('.review')
    }
    await editor.fill(text)
    await press(32)
    await chat.waitForFunction(() => document.querySelector('[contenteditable]').innerText.includes('[Chat Person A]'))
    await press(-54)
    await editor.press('Enter')
    await chat.waitForFunction(() => window.sent.length === 1)
    assert.deepEqual(await chat.evaluate(()=>window.sent),[masked],host + ' must send the reviewed draft once.')
    if (host === 'chatgpt.com') {
      await chat.evaluate(()=>history.pushState({},'', '/c/first-chat'))
      await new Promise(resolve=>setTimeout(resolve,650))
      await chat.evaluate(()=>{
        const sent=document.createElement('div')
        sent.dataset.messageAuthorRole='user'
        sent.textContent=window.sent[0]
        document.querySelector('#answer').parentElement.before(sent)
      })
    }
    await chat.locator('#answer').evaluate(n=>n.textContent='Hello [Chat Person A]')
    const frame=await chat.waitForEvent('framenavigated',{predicate:f=>f.url().includes('/reply.html#')})
    await frame.waitForFunction(()=>document.querySelector('#answer')?.textContent==='Hello zara akhtar')
    await chat.locator('#answer').waitFor({state:'hidden'})
    await frame.getByRole('button',{name:'Show masked',exact:true}).click()
    await chat.locator('#answer').waitFor({state:'visible'})
    await frame.getByRole('button',{name:'Show restored',exact:true}).click()
    await chat.locator('#answer').waitFor({state:'hidden'})
    await chat.locator('#answer').evaluate(n=>n.textContent+='!')
    await frame.waitForFunction(()=>document.querySelector('#answer').textContent.endsWith('!'))
    assert.equal(await chat.locator('#answer').textContent(),'Hello [Chat Person A]!')
    assert.doesNotMatch(await chat.locator('body').innerText(),/zara/)
    if (host === 'chatgpt.com') {
      await panel.evaluate(()=>document.querySelector('#read').click())
      await panel.waitForFunction(()=>document.querySelector('#result').textContent==='Hello zara akhtar!')
    }
    await editor.fill(masked + '. my name is mina khan')
    await press(32)
    await chat.waitForFunction(() => document.querySelector('[contenteditable]').innerText.includes('[Chat Person B]'))
    assert.equal(await editor.innerText(),masked + '. my name is [Chat Person B]')
    assert.equal(await chat.evaluate(()=>window.sent.length),1)
  }
  console.log('Inline masking, remasking, restoration, guarded sends, credential blocking, edits and navigation passed')
}catch(e){
  await context.pages().at(-1).screenshot({path:'dist/inline-error.png'})
  throw e
}finally{await context.close()}


