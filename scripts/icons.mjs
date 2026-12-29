import { chromium } from 'playwright-core'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const browser = await chromium.launch({channel:'chromium'})
try {
  const page = await browser.newPage()
  await page.goto(pathToFileURL(resolve('extension/veil.svg')).href)
  // Chrome uses the same raster icon on both light and dark toolbars.
  await page.locator('path').evaluate(path => path.setAttribute('fill','#777579'))
  for (const size of [16, 32, 48, 128]) {
    await page.setViewportSize({width:size,height:size})
    await page.screenshot({path:'extension/icon-' + size + '.png', omitBackground:true})
  }
} finally {
  await browser.close()
}
