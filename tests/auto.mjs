import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'

const folder = resolve(process.env.VEIL_EXTENSION || 'extension')
const context = await chromium.launchPersistentContext('', {
  channel:'chromium', headless:true, viewport:{width:360,height:860},
  args:['--disable-extensions-except=' + folder, '--load-extension=' + folder]
})
context.setDefaultTimeout(15000)
try {
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
  const panel = context.pages()[0]
  await panel.goto(new URL('panel.html', worker.url()).href)
  const chat = await context.newPage()
  const click = id => panel.evaluate(id => document.getElementById(id).click(), id)
  const waitText = (id, value) => panel.waitForFunction(([id,value]) =>
    document.getElementById(id).textContent.includes(value), [id,value])
  await panel.selectOption('#mode','auto')
  let html
  await chat.route('**/*', r => r.fulfill({contentType:'text/html', body:html}))
  for (const [name, url, path, editor, button, answer] of [
    ['ChatGPT','https://chatgpt.com/', '/c/one','id="prompt-textarea"','data-testid="send-button"','<div data-message-author-role="assistant" id="answer"></div>'],
    ['Gemini','https://gemini.google.com/app','/app/one','class="ql-editor"','class="send-button"','<model-response id="answer" style="display:block"></model-response>'],
    ['Claude','https://claude.ai/new','/chat/one','class="ProseMirror"','aria-label="Send message"','<div class="font-claude-response" id="answer"></div>'],
  ]) {
    html = '<div contenteditable="true" style="min-height:42px" ' + editor +
      '></div><button ' + button + '>Send</button><article></article>' + answer
    await chat.goto(url)
    await chat.bringToFront()
    await waitText('provider',name)
    await chat.evaluate(path => {
      window.sends = 0
      document.querySelector('button').onclick = () => {
        window.sends++
        const input = document.querySelector('[contenteditable]')
        document.querySelector('article').textContent = input.innerText
        input.textContent = ''
        history.pushState({},'',path)
        document.querySelector('#answer').textContent = 'Writing…'
      }
    }, path)
    await panel.fill('#prompt','password=fictional')
    assert.ok(await panel.isDisabled('#insert'))
    assert.ok(await panel.isDisabled('#copy'))
    const prompt = 'Write a proposal for Muhammad Haseeb at VentureFit for $500.'
    await panel.fill('#prompt',prompt)
    await panel.waitForFunction(() => !document.querySelector('#insert').disabled)
    const masked = await panel.textContent('#preview')
    assert.doesNotMatch(masked,/Muhammad|VentureFit|\$500/)
    await click('insert')
    await waitText('result','Writing…')
    assert.equal(await chat.innerText('article'),masked)
    await chat.evaluate(() => {
      document.querySelector('#answer').textContent = 'Reply — ' + document.querySelector('article').textContent
    })
    await waitText('result',prompt)
    assert.equal(await chat.evaluate(() => window.sends),1)
    assert.doesNotMatch(await chat.innerText('body'),/Muhammad|VentureFit/)
    assert.ok(await panel.evaluate(() => document.body.scrollWidth <= innerWidth))
    if (name === 'Gemini' && process.env.VEIL_SCREENSHOT) {
      await panel.fill('#prompt','Email Muhammad Haseeb at VentureFit.')
      await panel.waitForFunction(() => !document.querySelector('#insert').disabled)
      await panel.screenshot({path:process.env.VEIL_SCREENSHOT, fullPage:true})
    }
    await chat.evaluate(() => history.pushState({},'',location.pathname + '2'))
    await waitText('status','Chat changed')
    assert.equal(await panel.textContent('#result'),'')
    await chat.evaluate(path => history.pushState({},'',path),path)
    await waitText('result',prompt)
    await chat.locator('button').evaluate(b => b.remove())
    await panel.fill('#prompt','Follow up with VentureFit.')
    await panel.waitForFunction(() => !document.querySelector('#insert').disabled)
    await click('insert')
    await waitText('status','Auto-send stopped')
    assert.equal(await chat.evaluate(() => window.sends),1)
    console.log(name + ' passed')
  }
} finally {
  await context.close()
}


