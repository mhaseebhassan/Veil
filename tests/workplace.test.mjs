import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../extension/session.mjs'

test('employment context resolves even a conflicting person prediction',()=>{
  const s=createSession()
  const text='mina why do u work at pixelgrid'
  const prompt=s.preview(text,'','balanced',[
    {start:0,end:4,kind:'PERSON'},
    {start:text.indexOf('pixelgrid'),end:text.length,kind:'PERSON'}
  ])
  assert.equal(prompt.output,'[Person A] why do u work at [Company A]')
  prompt.remember()
  assert.equal(s.restore(prompt.output),text)
})
test('routine workplace expressions are not automatically company names',()=>{
  for(const value of ['home','the office','night','a hospital','noon','least twice']){
    const draft=createSession().preview('i work at '+value,'','balanced')
    assert.ok(!draft.kinds.includes('ORG'),value)
  }
})
