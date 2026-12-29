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
