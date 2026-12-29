import test from 'node:test'
import assert from 'node:assert/strict'
import {detect} from '../extension/detect.mjs'
import {examples, scoreDetection} from './score-detection.mjs'

test('casual prompts, contact details and negative examples match the rule-based scanner', () => {
  const report = scoreDetection(examples, examples.map(({text}) => detect(text, '', 'balanced')))
  assert.deepEqual(report, {missed:[], falseAlarms:[], wrongCategories:[]})
})

test('detection scoring distinguishes missed details, false alarms and category errors', () => {
  const report = scoreDetection([{id:'synthetic', text:'Ali works at Acme', expected:[['Ali','PERSON'],['Acme','ORG']]}], [[
    {start:0, end:3, kind:'ORG'}, {start:4, end:9, kind:'PERSON'},
  ]])
  assert.equal(report.missed[0].value, 'Acme')
  assert.equal(report.falseAlarms[0].value, 'works')
  assert.equal(report.wrongCategories[0].value, 'Ali')
})
