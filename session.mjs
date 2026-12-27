import {detect} from './detect.mjs'

export function createSession() {
  const id = crypto.randomUUID().slice(0, 8).toUpperCase()
  const aliases = new Map()
  const originals = new Map()
  const identities = new Set()

  function preview(text, terms, level = 'basic', learned = []) {
    const pending = new Map()
    const dictionary = [terms, ...identities].join('\n')
    const spans = detect(text, dictionary, level, learned)
    const marks = []
    let output = '', cursor = 0, secrets = 0
    for (const {start, end, kind} of spans) {
      output += text.slice(cursor, start)
      cursor = end
      const offset = output.length
      if (kind === 'SECRET') {
        secrets++
        output += '[REDACTED]'
        marks.push({start:offset, end:output.length, kind})
        continue
      }
      const value = text.slice(start, end)
      if (!aliases.has(value) && !pending.has(value)) {
        pending.set(value, kind + '_' + id + '_' + (aliases.size + pending.size + 1))
      }
      const alias = aliases.get(value) ?? pending.get(value)
      output += alias
      marks.push({start:offset, end:output.length, kind:alias.split('_')[0]})
    }
    output += text.slice(cursor)
    return {output, marks, kinds: marks.map(m => m.kind), count: spans.length, secrets, blocked: level === 'strict' && secrets > 0, remember() {
      for (const [value, alias] of pending) {
        aliases.set(value, alias)
        originals.set(alias, value)
        if (/^(PERSON|ORG|PLACE)_/.test(alias)) identities.add(value)
      }
    }}
  }

  function restore(text) {
    return text.replace(/\b[A-Z]+_[A-F0-9]{8}_\d+\b/gi,
      token => originals.get(token.toUpperCase()) ?? token)
  }

  return {preview, restore}
}




