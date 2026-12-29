import {chromium} from 'playwright-core'
import {resolve} from 'node:path'

const folder = resolve(process.env.VEIL_EXTENSION || 'extension')
const context = await chromium.launchPersistentContext('', {
  channel:'chromium',
  headless:true,
  args:['--disable-extensions-except=' + folder, '--load-extension=' + folder],
})
const providers = [
  ['ChatGPT', 'https://chatgpt.com/'],
  ['Gemini', 'https://gemini.google.com/app'],
  ['Claude', 'https://claude.ai/new'],
]
const pause = ms => new Promise(resolve => setTimeout(resolve, ms))

try {
  const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker', {timeout:10000})
  let unavailable = false
  for (const [name, url] of providers) {
    const page = await context.newPage()
    try {
      const response = await page.goto(url, {waitUntil:'domcontentloaded', timeout:18000})
      if (response && response.status() >= 400) throw new Error('HTTP ' + response.status())
      const origin = new URL(url).origin
      const request = async message => {
        if (new URL(page.url()).origin !== origin) throw new Error('Redirected away from the provider')
        await page.bringToFront()
        return worker.evaluate(async message => {
          const [tab] = await chrome.tabs.query({active:true, currentWindow:true})
          if (!tab?.id) return null
          return chrome.tabs.sendMessage(tab.id, message, {frameId:0}).catch(() => null)
        }, message)
      }
      let state
      for (let attempt = 0; !state?.ready && attempt < 9; attempt++) {
        if (attempt) await pause(1000)
        state = await request({action:'status'})
      }
      if (!state?.ready || state.name !== name) throw new Error('No supported composer visible in the signed-out session')
      const result = await request({
        action:'insert', route:state.route, text:'Veil smoke check for [Person A].',
      })
      if (!result?.ok) throw new Error(result?.error || 'The live editor rejected the test draft')
      await page.keyboard.press('ControlOrMeta+A')
      await page.keyboard.press('Backspace')
      console.log(name + ': inserted a synthetic draft and cleared it')
    } catch (error) {
      unavailable = true
      const message = error.message.split('\n')[0]
      console.log(name + ': unavailable (' + message + ')')
    } finally {
      await page.close()
    }
  }
  if (unavailable) process.exitCode = 1
} finally {
  await context.close()
}
