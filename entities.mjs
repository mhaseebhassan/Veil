import nlp from './vendor/compromise.mjs'

export function entities(text, level, add) {
  const doc = nlp(text)
  function collect(view, kind) {
    for (const {offset} of view.out('offset')) {
      const value = text.slice(offset.start, offset.start + offset.length)
      if (value.trim()) add(offset.start, value, kind)
    }
  }
  collect(doc.people(), 'PERSON')
  collect(doc.organizations(), 'ORG')
  for (const m of text.matchAll(/\b(?:[A-Z][a-z]+[A-Z][a-zA-Z]+|(?:[A-Z][\w&.-]* ){1,3}(?:Inc|LLC|Ltd|Labs|Corp|Technologies|Group))\b/g)) {
    add(m.index, m[0], 'ORG')
  }
  if (level !== 'strict') return
  collect(doc.places(), 'PLACE')
  for (const [kind, pattern] of [
    ['DATE', /\b\d{1,4}[-/]\d{1,2}[-/]\d{1,4}\b/g],
    ['ID', /\b(?:[A-Z]{2,}-)?\d{4,}\b/g],
    ['NAME', /\b[A-Z][a-z]{2,}\b/g],
  ]) {
    for (const m of text.matchAll(pattern)) add(m.index, m[0], kind)
  }
}
