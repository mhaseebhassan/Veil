import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const browser=await chromium.launch({channel:'chromium',headless:true})
try{
  const page=await browser.newPage()
  page.setDefaultTimeout(45000)
  const url=process.argv[2]||'https://veil.test/'
  if(!process.argv[2])await page.route('https://veil.test/**',route=>{
    const file=new URL(route.request().url()).pathname.slice(1)||'index.html'
    return route.fulfill({path:resolve('dist/site',file)})
  })
  const traffic=[]
  page.on('request',req=>traffic.push(req.url()))
  page.on('pageerror',e=>console.log(e.message.slice(0,200)))
  await page.goto(url)
  await page.selectOption('#theme','dark')
  await page.reload()
  assert.equal(await page.inputValue('#theme'),'dark')
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'dark')
  await page.selectOption('#theme','light')
  assert.equal(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),'light')
  await page.selectOption('#theme','system')
  await page.fill('#input','lina why do you work at pixelgrid')
  await page.waitForSelector('#copy:enabled')
  assert.match(await page.textContent('#preview'),/Company_/)
  await page.fill('#input','')
  await page.evaluate(()=>{navigator.clipboard.writeText=async text=>{window.copied=text}})
  await page.click('#example')
  await page.waitForSelector('#copy:enabled')
  const phrase=await page.inputValue('#input')
  await page.click('#copy')
  const masked=await page.evaluate(()=>window.copied)
  assert.doesNotMatch(masked,/Ada|MoonLake|example.org/)
  await page.click('#restoreTab')
  await page.fill('#reply',masked)
  assert.equal(await page.textContent('#result'),phrase)
  await page.click('#protectTab')
  await page.uncheck('#mode')
  await page.fill('#input','my name is zara akhtar')
  assert.ok(await page.isDisabled('#copy'))
  await page.click('#scan')
  await page.waitForSelector('#copy:enabled')
  assert.doesNotMatch(await page.textContent('#preview'),/akhtar/)
  await page.click('#preview mark[role=button]')
  await page.click('dialog.review button:text-is("Company")')
  await page.waitForSelector('#copy:enabled')
  assert.match(await page.textContent('#preview'),/Company_/)
  await page.click('#copy')
  await page.click('#restoreTab')
  await page.fill('#reply',await page.evaluate(()=>window.copied))
  assert.equal(await page.textContent('#result'),'my name is zara akhtar')
  await page.click('#protectTab')
  assert.ok(traffic.every(u=>u.startsWith(url) && !u.includes('akhtar')))
  console.log('No-login website passed with local inference',traffic.length,'same-site requests')
  for(const width of [1440,1024,820,740,375,320]){
    await page.setViewportSize({width,height:900})
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
    assert.ok(await page.evaluate(()=>document.body.scrollWidth<=innerWidth))
    if(process.env.VEIL_SHOTS){
      await page.evaluate(()=>window.scrollTo(0,0))
      await page.screenshot({path:'dist/site-'+width+'.png'})
    }
  }
} finally {await browser.close()}




