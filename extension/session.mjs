import {detect} from './detect.mjs'

export function createSession() {
  const id = crypto.randomUUID().slice(0, 8).toUpperCase()
  const aliases = new Map()
  const originals = new Map()
  const identities = new Set()

  function preview(text, terms, level = 'basic') {
    const pending = new Map()
    const dictionary = [terms, ...identities].join('\n')
    const spans = detect(text, dictionary, level)
    let output = '', cursor = 0, secrets = 0
    for (const {start, end, kind} of spans) {
      output += text.slice(cursor, start)
      cursor = end
      if (kind === 'SECRET') {
        secrets++
        output += '[REDACTED]'
        continue
      }
      const value = text.slice(start, end)
      if (!aliases.has(value) && !pending.has(value)) {
        pending.set(value, kind + '_' + id + '_' + (aliases.size + pending.size + 1))
      }
      output += aliases.get(value) ?? pending.get(value)
    }
    output += text.slice(cursor)
    return {output, count: spans.length, secrets, blocked: level === 'strict' && secrets > 0, kinds: spans.map(s => s.kind), remember() {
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


