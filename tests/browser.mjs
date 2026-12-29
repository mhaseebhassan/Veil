import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'

const folder = resolve(process.env.VEIL_EXTENSION || 'extension')
const context = await chromium.launchPersistentContext('', {
  channel: 'chromium', headless: true, viewport: {width: 360, height: 860},
  args: ['--disable-extensions-except=' + folder, '--load-extension=' + folder]
})
context.setDefaultTimeout(5000)
try {
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
  const panel = context.pages()[0]
  await panel.goto(new URL('panel.html', worker.url()).href)
  await panel.waitForFunction(() => document.querySelector('#provider').textContent === 'Copy only')
  assert.ok(await panel.isHidden('#insert'))
  assert.ok(await panel.isHidden('#read'))
  await panel.fill('#prompt','Example')
  await panel.waitForSelector('#copy:enabled')
  const chat = await context.newPage()
  await chat.route('**/*', route => route.fulfill({contentType:'text/html', body:
    '<div contenteditable="true" id="prompt-textarea" style="min-height:40px"></div><div data-message-author-role="assistant"></div>'}))
  await chat.goto('https://chatgpt.com/')
  await chat.bringToFront()
  await panel.waitForFunction(() => document.querySelector('#provider').textContent === 'ChatGPT')
  await panel.evaluate(() => {
    navigator.clipboard.writeText = async text => { window.copied = text }
  })
  const prompt = 'Send Ada a quote for $500'
  await panel.click('#dictionary summary')
  await panel.click('#raw summary')
  await panel.selectOption('#level','basic')
  await panel.fill('#terms', 'Ada')
  await panel.fill('#prompt', prompt)
  await panel.waitForSelector('#insert:enabled')
  const preview = await panel.textContent('#preview')
  assert.doesNotMatch(preview, /Ada|\$500\b/)
  assert.match(preview, /\[Private term A\].+\[Amount A\]/)
  assert.ok(await panel.evaluate(() => document.body.scrollWidth <= innerWidth))
  if (process.env.VEIL_SCREENSHOT) await panel.screenshot({path:process.env.VEIL_SCREENSHOT, fullPage:true})
  const click = id => panel.evaluate(id => document.getElementById(id).click(), id)
  await click('insert')
  await panel.waitForFunction(() => document.querySelector('#status').textContent)
  assert.equal(await chat.innerText('#prompt-textarea'), preview, await panel.innerText('#status'))
  await click('insert')
  await panel.waitForFunction(() => document.querySelector('#status').textContent.includes('empty'))
  assert.equal(await chat.innerText('#prompt-textarea'), preview)
  await chat.locator('[data-message-author-role]').evaluate((node, text) => node.textContent = text, preview)
  await click('read')
  await panel.waitForFunction(() => document.querySelector('#result').textContent)
  assert.equal(await panel.innerText('#result'), prompt)
  assert.equal(await chat.innerText('[data-message-author-role]'), preview)
  await click('copyReply')
  await panel.waitForFunction(() => document.querySelector('#replyStatus').textContent.includes('copied'))
  assert.equal(await panel.evaluate(() => window.copied), prompt)
  assert.equal(await panel.inputValue('#reply'), preview)
  // A restored value can look like a real panel alias. Never expand it twice.
  await panel.evaluate(() => {
    const send = chrome.runtime.sendMessage.bind(chrome.runtime)
    chrome.runtime.sendMessage = message => {
      if (message.action !== 'restore') return send(message)
      window.lookups = message.aliases
      return Promise.resolve({values:['[Private term A]']})
    }
    window.resetMessaging = () => { chrome.runtime.sendMessage = send }
  })
  await panel.fill('#reply','[Chat Person A] and [Private term A] and [Chat Person A]')
  assert.equal(await panel.innerText('#result'), '[Private term A] and Ada and [Private term A]')
  assert.deepEqual(await panel.evaluate(() => window.lookups), ['[Chat Person A]'])
  await panel.evaluate(() => window.resetMessaging())
  await panel.fill('#reply','')
  assert.ok(await panel.isHidden('#copyReply'))
  await click('clear')
  await panel.keyboard.press('Escape')
  assert.equal(await panel.inputValue('#prompt'), prompt)
  await click('clear')
  await panel.click('#erase')
  await panel.waitForFunction(() => !document.querySelector('#prompt').value)
  await panel.fill('#reply', preview)
  assert.equal(await panel.innerText('#result'), preview)
  await panel.fill('#terms', 'Ada')
  await panel.fill('#prompt', 'Ada' + String.fromCharCode(10) + 'password=fake-value')
  await click('copy')
  const copied = await panel.evaluate(() => window.copied)
  assert.equal(copied, await panel.textContent('#preview'))
  assert.doesNotMatch(copied, /Ada|fake-value/)
  await panel.fill('#reply', copied)
  assert.equal(await panel.textContent('#result'), 'Ada' + String.fromCharCode(10) + '[REDACTED]')
  await panel.fill('#prompt','use orchid and ORCHID')
  await panel.locator('#prompt').evaluate(field => field.setSelectionRange(4,10))
  await click('mask')
  assert.doesNotMatch(await panel.textContent('#preview'), /orchid/i)
  assert.match(await panel.inputValue('#terms'), /orchid/)
  await panel.locator('#preview mark button').first().click()
  await panel.check('dialog.review input[name=visible]')
  await panel.click('dialog.review button[type=submit]')
  await panel.waitForSelector('#preview mark.kept')
  await panel.locator('#prompt').evaluate(field => field.setSelectionRange(4,10))
  await click('mask')
  assert.doesNotMatch(await panel.textContent('#preview'), /orchid/i)
  console.log('Chromium extension round trip passed')
} finally {
  await context.close()
}










