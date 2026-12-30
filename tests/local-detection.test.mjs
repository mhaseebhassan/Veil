import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../extension/session.mjs'

test('credentials in prose, environment assignments and Google-style tokens redact at every level', () => {
  for (const level of ['basic','balanced','strict']) {
    for (const [text,value] of [
      ['my password is DemoValue2!', 'DemoValue2!'],
      ['DB_PASSWORD=synthetic-only', 'synthetic-only'],
      ['The sample key is AIzaSyFAKE_TEST_TOKEN_12345678901234', 'AIzaSyFAKE_TEST_TOKEN_12345678901234'],
    ]) {
      const session = createSession()
      const draft = session.preview(text,'',level)
      assert.ok(draft.secrets)
      assert.ok(!draft.output.includes(value))
      draft.remember()
      assert.equal(session.restore(draft.output),draft.output)
    }
  }
})

test('CNICs and obfuscated emails receive distinct reversible aliases at every level', () => {
  for (const level of ['basic','balanced','strict']) {
    for (const cnic of ['00000-0000041-0','0000000000420','00000 0000043 0','۰۰۰۰۰-۰۰۰۰۰۴۴-۰']) {
      const session = createSession('Chat ')
      const text = 'CNIC: ' + cnic + ', email ali.khan [at] example.com'
      const draft = session.preview(text,'',level)
      assert.match(draft.output,/\[Chat CNIC A\].*\[Chat Email A\]/)
      draft.remember()
      assert.equal(session.restore(draft.output),text)
      assert.equal(session.preview(draft.output,'',level).output,draft.output)
    }
  }
})

test('CNIC evidence corrects a model-only credential label, while explicit passwords still redact', () => {
  const value = '00000-0000041-0'
  const text = 'Applicant CNIC: ' + value
  const learned = [{start:text.indexOf(value),end:text.length,kind:'SECRET'}]
  assert.equal(createSession().preview(text,'','balanced',learned).output,'Applicant CNIC: [CNIC A]')
  assert.equal(createSession().preview('password=' + value,'','balanced').output,'[REDACTED]')
})

test('conjunctions survive entity tagging and Strict preserves ordinary capitalization', () => {
  const text = 'Ask Bilal and Sana to send Hamza the report'
  const labels = [['Bilal','PERSON'],['and','ORG'],['Sana','PERSON'],['Hamza','PERSON']]
  const learned = labels.map(([value,kind]) => ({start:text.indexOf(value),end:text.indexOf(value)+value.length,kind}))
  for (const level of ['balanced','strict']) {
    const output = createSession().preview(text,'',level,learned).output
    assert.equal(output,'Ask [Person A] and [Person B] to send [Person C] the report')
  }
  const ordinary = 'Please Summarize this paragraph. Keep the original tone.'
  assert.equal(createSession().preview(ordinary,'','strict').output,ordinary)
})

test('Roman Urdu cues preserve surrounding speech while masking names and addresses', () => {
  const text = 'mera naam hina asghar hai aur mera pata House 8, Neem Lane, Lahore hai.'
  const learned = [
    {start:0,end:text.indexOf(' aur'),kind:'PERSON'},
    {start:text.indexOf('mera pata'),end:text.length-1,kind:'ADDRESS'},
  ]
  const session = createSession()
  const draft = session.preview(text,'','balanced',learned)
  assert.equal(draft.output,'mera naam [Person A] hai aur mera pata [Address A] hai.')
  draft.remember()
  assert.equal(session.restore(draft.output),text)
})
