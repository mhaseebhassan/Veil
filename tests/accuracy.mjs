import assert from 'node:assert/strict'
import {mkdirSync, writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium} from 'playwright-core'
import {makeCorpus} from './accuracy-corpus.mjs'

const {templates, prompts} = makeCorpus()
const dir = resolve('accuracy')
const modes = ['basic', 'balanced', 'strict']
const kinds = [...new Set(prompts.flatMap(prompt => prompt.labels.map(label => label.kind)))].sort()
const fresh = () => ({labels:0, predictions:0, exact:0, fullyMasked:0})
const results = Object.fromEntries(modes.map(mode => [mode, {
  overall:fresh(), byType:Object.fromEntries([...kinds,'NAME'].map(kind => [kind,fresh()])),
  cleanPrompts:0, cleanWithMasks:0, restorePassed:0, restoreCases:0, credentialPromptsBlocked:0,
}]))
const misses = []
const falsePositives = []
const restoreFailures = []
const overlaps = (a,b) => a.start < b.end && a.end > b.start
const sameSpan = (a,b) => a.start === b.start && a.end === b.end
function fullyCovered(label, predictions) {
  let through = label.start
  for (const mark of predictions) {
    if (mark.end <= through) continue
    if (mark.start > through) return false
    through = mark.end
    if (through >= label.end) return true
  }
  return false
}
assert.equal(new Set(templates.map(t => t.pattern)).size, templates.length)
assert.equal(new Set(prompts.map(p => p.text)).size, prompts.length)
for (const {text,labels} of prompts) {
  for (const label of labels) assert.equal(text.slice(label.start,label.end), label.value)
}

const browser = await chromium.launch({channel:'chromium', headless:true})
try {
  const page = await browser.newPage()
  await page.route('https://veil-accuracy.test/**', route => {
    const file = new URL(route.request().url()).pathname.slice(1)
    if (!file) return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Veil baseline</title>'})
    return route.fulfill({path:resolve('extension',file)})
  })
  await page.goto('https://veil-accuracy.test/')
  for (let from = 0; from < prompts.length; from += 32) {
    const batch = prompts.slice(from,from+32)
    const observed = await page.evaluate(async ({batch,modes}) => {
      const {scan} = await import('/engine/client.mjs')
      const {createSession} = await import('/session.mjs')
      const rows = []
      for (const {text,terms} of batch) {
        // Balanced and Strict share the exact model result. Strict changes the
        // downstream rules only. Basic takes the production no-model path.
        const learned = await scan(text,'balanced')
        const basic = await scan(text,'basic')
        rows.push(modes.map(mode => {
          const session = createSession()
          const draft = session.preview(text,terms,mode,mode === 'basic' ? basic : learned)
          const predictions = draft.marks.map(mark => ({
            start:mark.sourceStart, end:mark.sourceEnd, kind:mark.kind,
            value:text.slice(mark.sourceStart,mark.sourceEnd),
            alias:draft.output.slice(mark.start,mark.end),
          }))
          draft.remember()
          // Simulate an AI quoting every alias in reverse order and without
          // changing its spelling. Include credentials to test non-restoration.
          const reversed = [...predictions].reverse()
          const reply = reversed.map(p => 'Reference: ' + p.alias).join('\n')
          const expected = reversed.map(p => 'Reference: ' + (p.kind === 'SECRET' ? '[REDACTED]' : p.value)).join('\n')
          const restored = session.restore(reply)
          return {predictions, blocked:draft.blocked, restoration:restored === expected
            ? null : {reply,expected,restored}}
        }))
      }
      return rows
    },{batch,modes})
    for (const [i, prompt] of batch.entries()) {
      for (const [j,mode] of modes.entries()) {
        const stats = results[mode]
        const {predictions,blocked,restoration} = observed[i][j]
        if (!prompt.labels.length) {
          stats.cleanPrompts++
          if (predictions.length) stats.cleanWithMasks++
        }
        if (blocked) stats.credentialPromptsBlocked++
        if (predictions.length) {
          stats.restoreCases++
          if (!restoration) stats.restorePassed++
          else restoreFailures.push({id:prompt.id,mode,...restoration})
        }
        for (const label of prompt.labels) {
          const type = stats.byType[label.kind]
          type.labels++
          stats.overall.labels++
          const covered = fullyCovered(label,predictions)
          if (covered) {
            type.fullyMasked++
            stats.overall.fullyMasked++
          }
          if (predictions.some(p => sameSpan(p,label) && p.kind === label.kind)) {
            type.exact++
            stats.overall.exact++
          } else {
            const touching = predictions.filter(p => overlaps(p,label))
            const reason = touching.some(p => sameSpan(p,label)) ? 'wrong_type'
              : covered ? 'different_boundary' : touching.length ? 'partial' : 'unmasked'
            misses.push({id:prompt.id,mode,reason,label,predictions:touching})
          }
        }
        for (const prediction of predictions) {
          stats.overall.predictions++
          stats.byType[prediction.kind].predictions++
          if (!prompt.labels.some(l => sameSpan(l,prediction) && l.kind === prediction.kind)) {
            falsePositives.push({id:prompt.id,mode,prediction})
          }
        }
      }
    }
    if (from % 256 === 0 || from+batch.length === prompts.length) {
      console.log('Scored ' + (from+batch.length) + '/' + prompts.length + ' prompts in all modes')
    }
  }
} finally {
  await browser.close()
}

function ratio(n,d) { return d ? n/d : null }
for (const stats of Object.values(results)) {
  for (const count of [stats.overall,...Object.values(stats.byType)]) {
    count.recall = ratio(count.exact,count.labels)
    count.precision = ratio(count.exact,count.predictions)
    count.fullMaskRecall = ratio(count.fullyMasked,count.labels)
  }
}
mkdirSync(dir,{recursive:true})
const writeJson = (file, data) => writeFileSync(resolve(dir,file),JSON.stringify(data,null,2)+'\n')
const writeLines = (file, rows) => writeFileSync(resolve(dir,file),rows.map(row => JSON.stringify(row)+'\n').join(''))
writeJson('templates.json',templates)
writeLines('prompts.jsonl',prompts)
writeJson('results.json',{synthetic:true,templates:templates.length,prompts:prompts.length,modes:results})
writeLines('misses.jsonl',misses)
writeLines('false-positives.jsonl',falsePositives)
writeJson('restore-failures.json',restoreFailures)
