import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../extension/session.mjs'

test('label correction preserves old and new aliases and never makes secrets reversible',()=>{
  const session=createSession()
  const input='mistwood mistwood'
  const a=session.preview(input,'mistwood')
  const alias=a.output.split(' ')[0]
  a.remember()
  a.relabel(alias,'ORG')
  const b=session.preview(input,'mistwood')
  assert.match(b.output,/^Company_[A-Z]+ Company_[A-Z]+$/)
  assert.equal(...b.output.split(' '))
  b.remember()
  assert.equal(session.restore(a.output),input)
  assert.equal(session.restore(b.output),input)
  assert.equal(session.preview('password=example').canRelabel('[REDACTED]'),false)
})
