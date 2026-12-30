import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {examples as ruleExamples, scoreDetection} from './score-detection.mjs'

const examples = [...ruleExamples, {
  id:'coordinated person names',
  text:'Ask Bilal and Sana to send Hamza the report',
  expected:[['Bilal','PERSON'],['Sana','PERSON'],['Hamza','PERSON']],
}]

const browser = await chromium.launch({channel:'chromium', headless:true})
try {
  const page = await browser.newPage()
  await page.route('https://veil.test/**', route => {
    const path = new URL(route.request().url()).pathname.slice(1) || 'index.html'
    return route.fulfill({path:resolve('dist/site', path)})
  })
  await page.goto('https://veil.test/')
  const predicted = await page.evaluate(async samples => {
    const {scan} = await import('/engine/client.mjs')
    const {detect} = await import('/detect.mjs')
    const results = []
    for (const {text} of samples) {
      results.push(detect(text, '', 'balanced', await scan(text, 'balanced')))
    }
    return results
  }, examples)
  const report = scoreDetection(examples, predicted)
  for (const [kind, errors] of Object.entries(report)) {
    console.log(kind, errors.length, errors.length ? JSON.stringify(errors) : '')
  }
  assert.deepEqual(report, {missed:[], falseAlarms:[], wrongCategories:[]})
} finally {
  await browser.close()
}
