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
  const providers = [
    ['ChatGPT','https://chatgpt.com/', '/c/one','chatgpt.html'],
    ['Gemini','https://gemini.google.com/app','/app/one','gemini.html'],
    ['Claude','https://claude.ai/new','/chat/one','claude.html'],
  ]
  await chat.route('**/*', route => {
    const origin = new URL(route.request().url()).origin
    const provider = providers.find(([,url]) => new URL(url).origin === origin)
    if (!provider) return route.abort()
    return route.fulfill({path:resolve('tests/fixtures', provider[3])})
  })
  for (const [name, url, path] of providers) {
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
        if (input.hasAttribute('data-composer-markdown')) input.setAttribute('aria-label', 'Work with ChatGPT')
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
    const editor = chat.getByRole('textbox')
    await panel.selectOption('#mode','manual')
    await panel.waitForSelector('#insert:enabled')
    await click('insert')
    await waitText('status','Check the draft and send on the site.')
    assert.equal(await editor.innerText(),masked)
    assert.equal(await chat.evaluate(() => window.sends),0)
    await editor.fill('')
    await panel.selectOption('#mode','auto')
    await panel.waitForSelector('#insert:enabled')
    await click('insert')
    await panel.waitForSelector('#confirmSend[open]')
    assert.equal(await panel.textContent('#sendPreview'),masked)
    assert.equal(await chat.evaluate(() => window.sends),0)
    if (name === 'ChatGPT') {
      await chat.evaluate(() => history.pushState({},'', '/c/other'))
      await panel.waitForSelector('#confirmSend[open]', {state:'hidden'})
      await waitText('status','Review it again')
      assert.equal(await panel.textContent('#sendPreview'),'')
      assert.equal(await chat.evaluate(() => window.sends),0)
      await chat.evaluate(() => history.pushState({},'', '/'))
      await panel.waitForFunction(text => document.querySelector('#prompt').value === text, prompt)
      await panel.waitForSelector('#insert:enabled')
      await click('insert')
      await panel.waitForSelector('#confirmSend[open]')
    }
    await click('sendConfirm')
    await waitText('result','Writing…')
    assert.equal(await chat.innerText('article'),masked)
    await chat.evaluate(() => {
      document.querySelector('#answer').textContent = 'Reply — ' + document.querySelector('article').textContent
    })
    await waitText('result',prompt)
    assert.equal(await panel.textContent('#result'), 'Reply — ' + prompt)
    assert.ok(await panel.isVisible('#copyReply'))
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
    assert.ok(await panel.isHidden('#copyReply'))
    await chat.evaluate(path => history.pushState({},'',path),path)
    await waitText('result',prompt)
    await chat.getByRole('button',{name:/^Send(?: message)?$/}).evaluate(b => b.remove())
    await panel.fill('#prompt','Follow up with VentureFit.')
    await panel.waitForFunction(() => !document.querySelector('#insert').disabled)
    await click('insert')
    await panel.waitForSelector('#confirmSend[open]')
    await panel.keyboard.press('Escape')
    assert.equal(await chat.evaluate(() => window.sends),1)
    await click('sendImmediately')
    await click('insert')
    assert.equal(await panel.locator('#confirmSend').getAttribute('open'),null)
    await waitText('status','Auto-send stopped')
    await click('sendImmediately')
    assert.equal(await chat.evaluate(() => window.sends),1)
    console.log(name + ' passed')
  }
  await panel.selectOption('#level','strict')
  await chat.goto(providers[0][1])
  await waitText('provider','ChatGPT')
  assert.equal(await panel.inputValue('#level'),'balanced')
  await panel.selectOption('#level','basic')
  await chat.goto(providers[2][1])
  await waitText('provider','Claude')
  assert.equal(await panel.inputValue('#level'),'strict')
  await chat.goto(providers[0][1])
  await waitText('provider','ChatGPT')
  assert.equal(await panel.inputValue('#level'),'basic')
  await panel.reload()
  await waitText('provider','ChatGPT')
  assert.equal(await panel.inputValue('#level'),'basic')
} finally {
  await context.close()
}


