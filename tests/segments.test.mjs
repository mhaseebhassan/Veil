import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../extension/session.mjs'

test('preview highlights exactly the replacements, including repeated aliases', () => {
  const draft = createSession().preview('Ada + Ada\npassword=example', 'Ada')
  const tokens = draft.marks.map(({start,end}) => draft.output.slice(start,end))
  assert.equal(tokens.length, 3)
  assert.equal(tokens[0], tokens[1])
  assert.equal(tokens[2], '[REDACTED]')
  assert.doesNotMatch(JSON.stringify(draft.marks), /example|Ada/)
  assert.equal(createSession().preview('TERM_12345678_1').marks.length, 0)
})
