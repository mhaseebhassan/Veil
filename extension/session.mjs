import {detect} from './detect.mjs'

export const categoryLabels = {
  PERSON:'Person', ORG:'Company', PLACE:'Place', ADDRESS:'Address', NAME:'Name',
  TERM:'Private term', IP:'IP', ID:'ID', URL:'Link', EMAIL:'Email', PHONE:'Phone',
  AMOUNT:'Amount', NUMBER:'Number', DATE:'Date', CNIC:'CNIC',
}
const aliasKey = alias => alias.toUpperCase()
const identities = new Set(['PERSON', 'ORG', 'PLACE'])
const bracketed = /\[[^\[\]\r\n]+\]/g
const generated = new RegExp('^\\[(?:Chat )?(?:' + Object.values(categoryLabels).join('|') + ') [A-Z]{1,3}\\]$')

export function applySelection(text, output, marks, selectedOffsets) {
  let result = ''
  let cursor = 0
  for (const mark of marks) {
    if (!selectedOffsets.has(mark.start)) continue
    result += text.slice(cursor,mark.sourceStart) + output.slice(mark.start,mark.end)
    cursor = mark.sourceEnd
  }
  return result + text.slice(cursor)
}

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
  const literals = new Set()

  function maskSelection(term) {
    const key = aliasKey(term.trim())
    if (!key) return
    for (const [value, edit] of edits) {
      if (edit.visible && aliasKey(value).includes(key)) edit.visible = false
    }
  }

  function preview(text, terms = '', level = 'basic', learned = []) {
    const reserved = new Set(literals)
    const tokens = []
    const predictions = [...learned]
    for (const {0:token, index:start} of text.matchAll(bracketed)) {
      const key = aliasKey(token)
      const end = start + token.length
      const known = originals.has(key)
      if (!known) reserved.add(key)
      // A literal in the private composer must survive restoration, even when
      // it happens to equal an alias sent earlier in this chat.
      if (!prefix && (known || /^\[Chat /i.test(token))) {
        predictions.push({start, end, kind:'TERM'})
      } else if (known || generated.test(token)) {
        tokens.push({start, end})
      }
    }
    const spans = detect(text, terms, level, predictions, [...learnedTerms, ...edits.keys()])
    const pending = new Map()
    const used = new Map(originals)
    const nextIndex = new Map()
    for (const [value, edit] of edits) {
      if (edit.alias) used.set(aliasKey(edit.alias), value)
    }
    const marks = []
    const editable = new Map()
    let output = '', cursor = 0, secrets = 0, count = 0, tokenIndex = 0
    for (const {start, end, kind} of spans) {
      while (tokens[tokenIndex]?.end <= start) tokenIndex++
      const token = tokens[tokenIndex]
      // A second inline scan can classify the words inside an existing alias.
      // Keep structured matches and credentials, even inside square brackets.
      if (token && start >= token.start && end <= token.end &&
          (identities.has(kind) || kind === 'NAME' || (prefix && (kind === 'TERM' || kind === 'NUMBER')) || kind === 'ADDRESS')) continue
      output += text.slice(cursor, start)
      cursor = end
      const offset = output.length
      const range = {start:offset, sourceStart:start, sourceEnd:end}
      if (kind === 'SECRET') {
        secrets++
        count++
        output += '[REDACTED]'
        marks.push({...range, end:output.length, kind})
        continue
      }

      const value = text.slice(start, end)
      const edit = edits.get(value)
      const saved = pending.get(value) ?? aliases.get(value)
      const category = edit?.kind ?? (kind === 'TERM' ? saved?.kind : null) ?? kind
      if (edit?.visible) {
        output += value
        marks.push({...range, end:output.length, kind:category, visible:true})
        editable.set(offset, {value, kind:category, alias:edit.alias, visible:true})
        continue
      }

      let alias = edit?.alias
      if (!alias && saved?.kind === category && !(edit && saved.custom)) alias = saved.alias
      if (!alias || reserved.has(aliasKey(alias)) ||
          (used.has(aliasKey(alias)) && used.get(aliasKey(alias)) !== value)) {
        let index = nextIndex.get(category) ?? 0
        do {
          alias = '[' + prefix + categoryLabels[category] + ' ' + letters(index++) + ']'
        } while (used.has(aliasKey(alias)) || reserved.has(aliasKey(alias)))
        nextIndex.set(category, index)
      }
      pending.set(value, {alias, kind:category, custom:alias === edit?.alias})
      used.set(aliasKey(alias), value)
      count++
      output += alias
      marks.push({...range, end:output.length, kind:category})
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
        if (visible && originals.has(aliasKey(entry.value))) {
          return 'This text matches an earlier replacement. Keep it masked to restore the reply correctly.'
        }
        const cleaned = label.trim()
        const alias = cleaned ? '[' + cleaned + ']' : undefined
        if (cleaned && (!/^[^\[\]\p{C}\p{Zl}\p{Zp}]{1,40}$/u.test(cleaned) ||
            /^(?:REDACTED$|Chat\s)/i.test(cleaned))) {
          return 'Use up to 40 characters without brackets. “REDACTED” and labels starting with “Chat ” are reserved.'
        }
        if (alias) {
          const key = aliasKey(alias)
          if (detect(cleaned).some(match => match.kind === 'SECRET')) {
            return 'Choose a label without credentials.'
          }
          if (aliasKey(cleaned) === aliasKey(entry.value) || reserved.has(key)) {
            return 'Choose a label that differs from the original text.'
          }
          if (used.has(key) && used.get(key) !== entry.value) {
            return 'That label is already in use. Choose another.'
          }
        }
        edits.set(entry.value, {kind, alias, visible})
      },
      remember(selectedOffsets) {
        const selected = selectedOffsets && new Set(marks
          .filter(mark => selectedOffsets.has(mark.start))
          .map(mark => editable.get(mark.start)?.value))
        for (const [value, entry] of pending) {
          if (selected && !selected.has(value)) continue
          aliases.set(value, entry)
          originals.set(aliasKey(entry.alias), value)
          if (identities.has(entry.kind)) learnedTerms.add(value)
        }
        const shared = selected ? applySelection(text, output, marks, selectedOffsets) : output
        for (const [token] of shared.matchAll(bracketed)) {
          const key = aliasKey(token)
          if (!originals.has(key) && token.length <= 42) literals.add(key)
        }
      },
    }
  }

  function restore(text) {
    return text.replace(bracketed, token => originals.get(aliasKey(token)) ?? token)
  }

  return {preview, restore, maskSelection}
}
