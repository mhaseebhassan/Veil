import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../extension/session.mjs'

test('only remembered previews restore, consistently within one session', () => {
  const session = createSession()
  const draft = session.preview('Ada Ada', 'Ada')
  const alias = draft.output.split(' ')[0]
  assert.equal(draft.output, alias + ' ' + alias)
  assert.equal(session.restore(alias), alias)
  draft.remember()
  assert.equal(session.preview('Ada', 'Ada').output, alias)
  assert.equal(session.restore(alias.toLowerCase() + "'s"), "Ada's")
  assert.equal(createSession().restore(alias), alias)
  assert.equal(session.restore(alias + '0'), alias + '0')
})

test('secrets are never restored', () => {
  const session = createSession()
  const draft = session.preview('token=example')
  draft.remember()
  assert.equal(draft.secrets, 1)
  assert.equal(session.restore(draft.output), '[REDACTED]')
})
