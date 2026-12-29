import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'

const folder = resolve(process.env.VEIL_EXTENSION || 'extension')
const context = await chromium.launchPersistentContext('', {
  channel:'chromium', headless:true,
  args:['--disable-extensions-except=' + folder, '--load-extension=' + folder]
})
context.setDefaultTimeout(15000)
try {
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker')
  const panel = context.pages()[0]
  await panel.goto(new URL('panel.html', worker.url()).href)
  const chat = await context.newPage()
  await chat.route('**/*', r => r.fulfill({contentType:'text/html',
    body:'<div class="ql-editor" contenteditable="true" style="height:80px"></div>'}))
  await chat.goto('https://gemini.google.com/app')
  await panel.waitForFunction(() => document.querySelector('#provider').textContent === 'Gemini')
  await panel.selectOption('#mode','auto')
  assert.equal(await panel.innerText('#verb'),'Send to Gemini')
  const prompt = 'Write a proposal for Ada Chen at MoonLake with a budget of $12,000.'
  for (const [width, colorScheme] of [[300,'dark'],[360,'light'],[480,'dark'],[600,'light']]) {
    await panel.setViewportSize({width,height:760})
    await panel.emulateMedia({colorScheme})
    await panel.fill('#prompt',prompt)
    await panel.waitForFunction(() => !document.querySelector('#insert').disabled)
    assert.ok(await panel.locator('mark').count() >= 3)
    const controls = await panel.locator('#mode,#level,#copy,#insert').evaluateAll(elements =>
      elements.map(control => [control.offsetHeight, getComputedStyle(control).borderRadius]))
    assert.deepEqual(controls, Array(4).fill([40, '9px']))
    await panel.locator('#prompt').evaluate(e => e.blur())
    if (process.env.VEIL_SHOTS) await panel.screenshot({
      path:resolve(process.env.VEIL_SHOTS, width + '.png'), fullPage:true})
    await panel.click('#insert')
    await panel.waitForSelector('#confirmSend[open]')
    assert.ok(await panel.locator('#confirmSend').evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth))
    await panel.keyboard.press('Escape')
    for (const value of ['', 'password=example', 'https://example.org/' + 'abcd'.repeat(60), '<svg onload=alert()>']) {
      await panel.fill('#prompt',value)
      assert.equal(await panel.locator('#preview svg').count(),0)
      assert.ok(await panel.evaluate(() => document.body.scrollWidth <= innerWidth))
      if (!value || value.startsWith('password')) assert.ok(await panel.isDisabled('#insert'))
    }
  }
  console.log('Panel layout passed at 300, 360, 480 and 600 px')
} finally {
  await context.close()
}

