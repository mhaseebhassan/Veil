import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../extension/session.mjs'

test('residence corrects an employer tag across turns and restores both aliases', () => {
  const s=createSession('Chat ')
  s.preview('i work at brightforge','','balanced').remember()
  const d=s.preview('i live in brightforge','','balanced',[{start:10,end:21,kind:'ORG'}])
  assert.equal(d.output,'i live in [Chat Place A]')
  d.remember()
  assert.equal(s.restore('[Chat Company A] [Chat Place A]'),'brightforge brightforge')
})

test('numeric details round trip in all modes', () => {
  for(const level of ['basic','balanced','strict']){
    const s=createSession('Chat ')
    const text='salary 2.5 lakh, 150,000 PKR, 58k, 100000, 42, ٠١٢٣'
    const draft=s.preview(text,'',level)
    assert.doesNotMatch(draft.output,/\p{Nd}/u)
    draft.remember()
    assert.equal(s.restore(draft.output),text)
  }
})

test('balanced detects a full name and compound brand offline', () => {
  const s = createSession()
  const prompt = 'Write a proposal for Muhammad Haseeb at VentureFit for $500.'
  const d = s.preview(prompt, '', 'balanced')
  assert.doesNotMatch(d.output, /Muhammad|Haseeb|VentureFit|500\./)
  assert.match(d.output, /\[Person A\]/)
  assert.match(d.output, /\[Company A\]/)
  d.remember()
  assert.equal(s.restore(d.output), prompt)
})

test('strict broadens coverage and blocks credential transfer', () => {
  const s = createSession()
  const prompt = 'visit London on 2026-03-18 ref AB-5721\npassword=example'
  const basic = s.preview(prompt, '', 'basic')
  assert.match(basic.output, /London/)
  assert.equal(basic.blocked, false)
  const strict = s.preview(prompt, '', 'strict')
  assert.doesNotMatch(strict.output, /London|2026-03|AB-5721|example/)
  assert.equal(strict.blocked, true)
})

test('private terms and secret redaction apply at every level', () => {
  for (const level of ['basic','balanced','strict']) {
    const d = createSession().preview('orchid\napi_key=sample', 'orchid', level)
    assert.doesNotMatch(d.output, /orchid|sample/)
    assert.equal(d.secrets, 1)
  }
})

test('learned identities remain protected after changing levels', () => {
  const session = createSession()
  const draft = session.preview('Ask Muhammad Haseeb at VentureFit', '', 'balanced')
  draft.remember()
  const next = session.preview('Ask Muhammad Haseeb at VentureFit', '', 'basic')
  assert.equal(next.output, draft.output)
  assert.doesNotMatch(next.output, /Muhammad|VentureFit/)
  assert.doesNotMatch(session.preview('venturefit', '', 'basic').output, /venturefit/)
  assert.equal(createSession().preview('venturefit').output, 'venturefit')
})

test('strict blocks pasted credential formats including partial key blocks', () => {
  for (const text of [
    '{"password":"dummy"}',
    'postgres://demo:dummy@db.example/demo',
    '-----BEGIN PRIVATE KEY-----\ndummy\n-----END PRIVATE KEY-----',
    '-----BEGIN RSA PRIVATE KEY-----\ndummy',
  ]) {
    const draft = createSession().preview(text, '', 'strict')
    assert.equal(draft.blocked, true)
    assert.doesNotMatch(draft.output, /dummy/)
  }
})

