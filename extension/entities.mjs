import nlp from './vendor/compromise.mjs'

export function entities(text, level, add) {
  const doc = nlp(text)
  function collect(view, kind) {
    for (const {offset} of view.out('offset')) {
      const raw = text.slice(offset.start, offset.start + offset.length)
      const leading = raw.match(/^[\s("'“‘]+/u)?.[0].length ?? 0
      const value = raw.slice(leading).replace(/[\s.,!?;:)"'”’]+$/u, '')
      if (value) add(offset.start + leading, value, kind)
    }
  }
  collect(doc.people(), 'PERSON')
  collect(doc.organizations(), 'ORG')
  // These cues catch unfamiliar names in lowercase without treating every
  // word after "hi" or before a comma as a person.
  collect(doc.match('my name is [#Singular #Singular?]', 0), 'PERSON')
  const addressed = doc.match('^(hey|hi|hello)? [#Singular] (how|what|why|where|can|could|who|are|did|do) (are|do|did|you|u)', 0)
  collect(addressed.not('(team|world|sir|friend|everyone|teacher|coach|doctor|assistant|boss|chatgpt|claude|gemini)'), 'PERSON')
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
