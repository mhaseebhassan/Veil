import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../extension/session.mjs'

test('label correction preserves old and new aliases and never makes secrets reversible',()=>{
  const session=createSession()
  const input='mistwood mistwood'
  const a=session.preview(input,'mistwood')
  a.remember()
  assert.equal(a.edit(0,{kind:'ORG',label:'',visible:false}),undefined)
  const b=session.preview(input,'mistwood')
  assert.equal(b.output,'[Company A] [Company A]')
  b.remember()
  assert.equal(session.restore(a.output),input)
  assert.equal(session.restore(b.output),input)
  assert.equal(session.preview('password=example').getEdit(0),undefined)
})

test('aliases stay stable, custom aliases are reversible and a label can return to automatic', () => {
  const session=createSession()
  const text='Keep Ada and Mira informed.'
  const first=session.preview(text,'Ada\nMira')
  first.remember()
  assert.deepEqual(first.marks.map(({start,end})=>first.output.slice(start,end)), ['[Private term A]','[Private term B]'])
  const offset=first.marks[0].start
  assert.match(first.edit(offset,{kind:'PERSON',label:'Private term B',visible:false}),/already in use/)
  assert.match(first.edit(offset,{kind:'PERSON',label:'[Injected]',visible:false}),/reserved|brackets/)
  assert.match(first.edit(offset,{kind:'PERSON',label:'Ada',visible:false}),/differs/)
  assert.match(first.edit(offset,{kind:'PERSON',label:'Chat Person A',visible:false}),/reserved/)
  assert.match(first.edit(offset,{kind:'PERSON',label:'password=example',visible:false}),/credential/)
  first.edit(offset,{kind:'PERSON',label:'Reviewer',visible:false})
  const second=session.preview(text,'Ada\nMira')
  assert.match(second.output,/\[Reviewer\]/)
  second.remember()
  assert.equal(session.restore(second.output),text)
  assert.equal(session.restore(first.output),text)
  second.edit(second.marks[0].start,{kind:'PERSON',label:'',visible:false})
  assert.match(session.preview(text,'Ada\nMira').output,/\[Person A\]/)
})

test('explicit masking reverses an earlier choice to keep the detail visible', () => {
  const session = createSession()
  const first = session.preview('Ada', 'Ada')
  first.edit(0, {kind:'PERSON', label:'', visible:true})
  assert.equal(session.preview('Ada').output, 'Ada')
  session.maskSelection('ada')
  assert.equal(session.preview('Ada', 'ada').output, '[Person A]')

  const full = session.preview('Mira Jones', 'Mira Jones')
  full.edit(0, {kind:'PERSON', label:'', visible:true})
  session.maskSelection('Mira')
  assert.doesNotMatch(session.preview('Mira Jones', 'Mira').output, /Mira/)
})

test('keeping a detail visible is reversible and never overrides a secret', () => {
  const session=createSession()
  const original=session.preview('Ada + Ada + adaptation','Ada')
  original.edit(0,{kind:'PERSON',label:'',visible:true})
  const visible=session.preview('Ada + Ada + adaptation')
  assert.equal(visible.output,'Ada + Ada + adaptation')
  assert.equal(visible.count,0)
  assert.equal(visible.marks.length,2)
  assert.ok(visible.marks.every(mark=>mark.visible))
  visible.edit(0,{kind:'PERSON',label:'',visible:false})
  assert.equal(session.preview('Ada + Ada').output,'[Person A] + [Person A]')
  const secret=session.preview('password=Ada')
  assert.equal(secret.output,'[REDACTED]')
  assert.equal(secret.getEdit(0),undefined)
})
