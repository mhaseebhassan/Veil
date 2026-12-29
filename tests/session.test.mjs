import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../extension/session.mjs'

test('only remembered previews restore, consistently within one session', () => {
  const session = createSession()
  const draft = session.preview('Ada Ada', 'Ada')
  const alias = '[Private term A]'
  assert.equal(draft.output, alias + ' ' + alias)
  assert.equal(session.restore(alias), alias)
  draft.remember()
  assert.equal(session.preview('Ada', 'Ada').output, alias)
  assert.equal(session.restore(alias.toLowerCase() + "'s"), "Ada's")
  assert.equal(createSession().restore(alias), alias)
  assert.equal(session.restore('[Private term A0]'), '[Private term A0]')
})

test('aliases avoid tokens already in the source and keep separate inline labels', () => {
  const panel = createSession()
  const inline = createSession('Chat ')
  const draft = panel.preview('[Private term A] and Ada', 'Ada')
  assert.equal(draft.output, '[Private term A] and [Private term B]')
  draft.remember()
  const inPage = inline.preview('Mira', 'Mira')
  inPage.remember()
  assert.equal(panel.restore(inPage.output), '[Chat Private term A]')
  assert.equal(inline.restore(inPage.output), 'Mira')
})

test('secrets are never restored', () => {
  const session = createSession()
  const draft = session.preview('token=example')
  draft.remember()
  assert.equal(draft.secrets, 1)
  assert.equal(session.restore(draft.output), '[REDACTED]')
})

test('a typed alias stays literal even after more details are shared', () => {
  const session = createSession()
  const first = session.preview('[Private term A], [Reviewer] and Mira', 'Mira')
  first.remember()
  const next = session.preview('Sam', 'Sam')
  assert.equal(next.output, '[Private term C]')
  assert.match(next.edit(0, {kind:'PERSON', label:'reviewer', visible:false}), /differs/)
  next.remember()
  assert.equal(session.restore(first.output), '[Private term A], [Reviewer] and Mira')
})

test('a new prompt can contain an earlier alias as literal text', () => {
  const session = createSession()
  const previous = session.preview('Ali', '', 'balanced')
  previous.remember()
  const text = '[Person A] and Ali'
  const draft = session.preview(text, '', 'strict', [{start:1, end:10, kind:'PERSON'}])
  assert.equal(draft.output, '[Private term A] and [Person A]')
  assert.match(draft.edit(0, {kind:'TERM', label:'', visible:true}), /earlier replacement/)
  draft.remember()
  assert.equal(session.restore(draft.output), text)
  assert.equal(session.restore(previous.output), 'Ali')
})

test('a second in-page scan preserves known aliases and catches additions', () => {
  const inline = createSession('Chat ')
  const previous = inline.preview('Ali', '', 'balanced')
  previous.remember()
  const text = previous.output + ' and Ali and Sara'
  const draft = inline.preview(text, '', 'strict', [{start:1, end:previous.output.length, kind:'PERSON'}])
  assert.equal(draft.output, '[Chat Person A] and [Chat Person A] and [Chat Person B]')
  assert.equal(draft.count, 2)
  draft.remember()
  assert.equal(inline.restore(draft.output), 'Ali and Ali and Sara')
  assert.ok(inline.preview('password=' + previous.output).secrets)
})

test('a remembered name does not mask part of a longer word or grapheme', () => {
  const session = createSession()
  const draft = session.preview('Ali', '', 'balanced')
  draft.remember()
  assert.equal(session.preview('alias Bali Ali\u0301 Ali').output, 'alias Bali Ali\u0301 [Person A]')
})
