import {detect} from './detect.mjs'

export const categoryLabels = {
  PERSON:'Person', ORG:'Company', PLACE:'Place', ADDRESS:'Address', NAME:'Name',
  TERM:'Private term', IP:'IP', ID:'ID', URL:'Link', EMAIL:'Email', PHONE:'Phone',
  AMOUNT:'Amount', DATE:'Date',
}
const aliasKey = alias => alias.toUpperCase()
const identities = new Set(['PERSON', 'ORG', 'PLACE'])

function letters(index) {
  let tag = ''
  do {
    tag = String.fromCharCode(65 + index % 26) + tag
    index = Math.floor(index / 26) - 1
  } while (index >= 0)
  return tag
}

export function createSession(prefix = '') {
  const aliases = new Map()
  const originals = new Map()
  const learnedTerms = new Set()
  const edits = new Map()

  function preview(text, terms = '', level = 'basic', learned = []) {
    const spans = detect(text, terms, level, learned, [...learnedTerms, ...edits.keys()])
    const pending = new Map()
    const used = new Map(originals)
    const reserved = aliasKey(text)
    for (const [value, edit] of edits) {
      if (edit.alias) used.set(aliasKey(edit.alias), value)
    }
    const marks = []
    const editable = new Map()
    let output = '', cursor = 0, secrets = 0, count = 0
    for (const {start, end, kind} of spans) {
      output += text.slice(cursor, start)
      cursor = end
      const offset = output.length
      if (kind === 'SECRET') {
        secrets++
        count++
        output += '[REDACTED]'
        marks.push({start:offset, end:output.length, kind})
        continue
      }

      const value = text.slice(start, end)
      const edit = edits.get(value)
      const saved = pending.get(value) ?? aliases.get(value)
      const category = edit?.kind ?? (kind === 'TERM' ? saved?.kind : null) ?? kind
      if (edit?.visible) {
        output += value
        marks.push({start:offset, end:output.length, kind:category, visible:true})
        editable.set(offset, {value, kind:category, alias:edit.alias, visible:true})
        continue
      }

      let alias = edit?.alias
      if (!alias && saved?.kind === category && !(edit && saved.custom)) alias = saved.alias
      if (!alias || reserved.includes(aliasKey(alias)) ||
          (used.has(aliasKey(alias)) && used.get(aliasKey(alias)) !== value)) {
        let index = 0
        do {
          alias = '[' + prefix + categoryLabels[category] + ' ' + letters(index++) + ']'
        } while (used.has(aliasKey(alias)) || reserved.includes(aliasKey(alias)))
      }
      pending.set(value, {alias, kind:category, custom:alias === edit?.alias})
      used.set(aliasKey(alias), value)
      count++
      output += alias
      marks.push({start:offset, end:output.length, kind:category})
      editable.set(offset, {value, kind:category, alias:edit?.alias, visible:false})
    }
    output += text.slice(cursor)

    return {
      output, marks, count, secrets, kinds:marks.filter(m => !m.visible).map(m => m.kind),
      blocked:level === 'strict' && secrets > 0,
      getEdit:offset => editable.get(offset),
      edit(offset, {kind, label, visible}) {
        const entry = editable.get(offset)
        if (!entry || !Object.hasOwn(categoryLabels, kind)) return 'This detail cannot be edited.'
        const cleaned = label.trim()
        const alias = cleaned ? '[' + cleaned + ']' : undefined
        if (cleaned && (!/^[^\[\]\p{C}\p{Zl}\p{Zp}]{1,40}$/u.test(cleaned) ||
            /^(?:REDACTED$|Chat\s)/i.test(cleaned))) {
          return 'Use up to 40 characters without brackets. “REDACTED” and labels starting with “Chat ” are reserved.'
        }
        if (alias) {
          const key = aliasKey(alias)
          if (aliasKey(cleaned) === aliasKey(entry.value) || reserved.includes(key)) {
            return 'Choose a label that differs from the original text.'
          }
          if (used.has(key) && used.get(key) !== entry.value) {
            return 'That label is already in use. Choose another.'
          }
        }
        edits.set(entry.value, {kind, alias, visible})
      },
      remember() {
        for (const [value, entry] of pending) {
          aliases.set(value, entry)
          originals.set(aliasKey(entry.alias), value)
          if (identities.has(entry.kind)) learnedTerms.add(value)
        }
      },
    }
  }

  function restore(text) {
    return text.replace(/\[[^\[\]\r\n]+\]/g, token => originals.get(aliasKey(token)) ?? token)
  }

  return {preview, restore}
}
