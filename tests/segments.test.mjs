import test from 'node:test'
import assert from 'node:assert/strict'
import {applySelection, createSession} from '../extension/session.mjs'

test('selective masking shares and remembers only the checked replacements', () => {
  const session = createSession('Chat ')
  const source = 'Send $500 to demo@example.org.'
  const draft = session.preview(source)
  const selected = new Set([draft.marks[1].start])
  const masked = applySelection(source,draft.output,draft.marks,selected)
  assert.equal(masked,'Send $500 to [Chat Email A].')
  draft.remember(selected)
  assert.equal(session.restore(masked),source)
  assert.equal(session.restore('[Chat Amount A]'),'[Chat Amount A]')
})

test('preview highlights exactly the replacements, including repeated aliases', () => {
  const draft = createSession().preview('Ada + Ada\npassword=example', 'Ada')
  const tokens = draft.marks.map(({start,end}) => draft.output.slice(start,end))
  assert.equal(tokens.length, 3)
  assert.equal(tokens[0], tokens[1])
  assert.equal(tokens[2], '[REDACTED]')
  assert.doesNotMatch(JSON.stringify(draft.marks), /example|Ada/)
  assert.equal(createSession().preview('TERM_12345678_1').marks.length, 0)
})

test('source positions and preview positions include kept details and credentials', () => {
  const session = createSession()
  const input = '😀 Ada + Mira\npassword=example'
  const first = session.preview(input, 'Ada\nMira')
  first.edit(first.marks[1].start, {kind:'PERSON', label:'', visible:true})
  const draft = session.preview(input, 'Ada\nMira')
  assert.deepEqual(draft.marks.map(mark => input.slice(mark.sourceStart, mark.sourceEnd)),
    ['Ada', 'Mira', 'password=example'])
  assert.deepEqual(draft.marks.map(mark => draft.output.slice(mark.start, mark.end)),
    ['[Private term A]', 'Mira', '[REDACTED]'])
  assert.doesNotMatch(JSON.stringify(draft.marks), /Ada|Mira|example/)
})
