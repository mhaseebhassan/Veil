import test from 'node:test'
import assert from 'node:assert/strict'
import {detect} from '../extension/detect.mjs'

test('structured values and case insensitive literal matches', () => {
  const text = 'a@example.org $2,500.50 10.0.0.1 +44 1234 567890 https://example.org/a c++'
  assert.deepEqual(detect(text, 'C++').map(h => h.kind),
    ['EMAIL','AMOUNT','IP','PHONE','URL','TERM'])
})

test('overlapping terms cannot split a secret', () => {
  const text = 'Sample password="fake value"'
  assert.deepEqual(detect(text, 'Sample pass\nfake'), [{start:0,end:text.length,kind:'SECRET'}])
})
