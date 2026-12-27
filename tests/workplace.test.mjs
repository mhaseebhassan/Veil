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
  assert.match(prompt.output,/^Person_[A-Z]{3,} why do u work at Company_[A-Z]{3,}$/)
  prompt.remember()
  assert.equal(s.restore(prompt.output),text)
})
test('routine workplace expressions are not automatically company names',()=>{
  for(const value of ['home','the office','night','a hospital','noon','least twice']){
    const draft=createSession().preview('i work at '+value,'','balanced')
    assert.ok(!draft.kinds.includes('ORG'),value)
  }
})
