import {entities} from './entities.mjs'
const rules = [
  ['SECRET', /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----[\s\S]*?(?:-----END (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|$)/gi],
  ['SECRET', /\b(?:access_token|client_secret|password|api[_-]?key|token)["']?\s*[:=]\s*[^\n]+|\b(?:https?|postgres(?:ql)?|mongodb|mysql):\/\/[^\s/]+:[^\s/]+@\S+/gi],
  ['SECRET', /\b(?:password|passwd|api[_ -]?key|secret|token)\s*[:=]\s*[^\n]+|\bBearer\s+\S+|\b(?:sk-|ghp_|github_pat_|AKIA)[\w-]{8,}|\beyJ[\w-]+\.[\w-]+\.[\w-]+/gi],
  ['URL', /https?:\/\/[^\s<>"']+/gi],
  ['EMAIL', /[\w.%+-]+@[\w.-]+\.[a-z]{2,}/gi],
  ['AMOUNT', /(?:[$€£]|\b(?:USD|EUR|PKR))\s*\d+(?:,\d+)*(?:\.\d+)?/gi],
  ['IP', /\b(?:\d{1,3}\.){3}\d{1,3}\b/g],
  ['PHONE', /\+?\d(?:[ ()-]*\d){8,14}\b/g],
]

const workContext = /\b(?:work(?:s|ed|ing)?\s+at|employed\s+by|employer\s+is|company\s+is)\s+$/iu
const ordinaryWorkplace = /^(?:home|office|scale|capacity|speed|night|noon|midnight|least|most|the|a|an|our|my|your|their|weekends?|school|work|once|dawn|dusk|sunrise|sunset|full|half|high|low|lunch|breakfast|dinner)\b/iu
const escapePattern = value => value.replace(/[.*+?^$()|[\]{}\\]/g, '\\$&')

// Keep balanced parentheses in links such as wiki/Sample_(album) while
// leaving Markdown delimiters and sentence punctuation in the prompt.
function linkText(raw) {
  const pairs = {')':'(', ']':'[', '}':'{'}
  const counts = {'(':0, ')':0, '[':0, ']':0, '{':0, '}':0}
  for (const character of raw) {
    if (Object.hasOwn(counts, character)) counts[character]++
  }
  let end = raw.length
  while (end) {
    const last = raw[end - 1]
    if (/[.,!?:;”’]/u.test(last)) {
      end--
      continue
    }
    if (!pairs[last] || counts[last] <= counts[pairs[last]]) break
    counts[last]--
    end--
  }
  return raw.slice(0, end)
}

export function detect(text, dictionary = '', level = 'basic', learned = [], sessionTerms = []) {
  const hits = []
  function add(start, value, kind) {
    hits.push({start, end: start + value.length, kind})
  }
  for (const [kind, pattern] of rules) {
    for (const match of text.matchAll(pattern)) {
      add(match.index, kind === 'URL' ? linkText(match[0]) : match[0], kind)
    }
  }
  for (const term of new Set(dictionary.split('\n').map(s => s.trim()).filter(Boolean))) {
    const literal = new RegExp(escapePattern(term), 'giu')
    for (const match of text.matchAll(literal)) add(match.index, match[0], 'TERM')
  }
  for (const term of new Set(sessionTerms)) {
    const literal = new RegExp('(?<![\\p{L}\\p{M}\\p{N}])' + escapePattern(term) + '(?![\\p{L}\\p{M}\\p{N}])', 'giu')
    for (const match of text.matchAll(literal)) add(match.index, match[0], 'TERM')
  }
  hits.push(...learned.map(span => ({...span})))
  if (level !== 'basic' && text.trim()) {
    entities(text, level, add)
    // A casual employment question often uses a lowercase employer.
    for (const match of text.matchAll(/(?<![\p{L}\p{M}\p{N}_-])\p{L}[\p{L}\p{M}\p{N}'’_-]{2,}(?=\s+(?:and|but|as|since)\b|[ \t]*(?:[,.!?](?:\s|$)|\r?\n|$))/giu)) {
      if (!ordinaryWorkplace.test(match[0]) && workContext.test(text.slice(Math.max(0, match.index - 64), match.index))) {
        add(match.index, match[0], 'ORG')
      }
    }
  }
  // Cover the entire union so overlapping rules cannot expose a suffix.
  const spans = []
  for (const hit of hits.sort((a,b) => a.start - b.start || b.end - a.end)) {
    const last = spans.at(-1)
    if (!last || last.end <= hit.start) spans.push(hit)
    else {
      last.end = Math.max(last.end, hit.end)
      if (hit.kind === 'SECRET') last.kind = 'SECRET'
    }
  }
  // Company evidence can resolve ambiguous person tags, but never secrets.
  if(level !== 'basic') {
    for (const span of spans) {
      if (!['PERSON','NAME','TERM'].includes(span.kind)) continue
      const prefix=text.slice(Math.max(0,span.start-60),span.start)
      if (workContext.test(prefix) && !ordinaryWorkplace.test(text.slice(span.start,span.end))) {
        span.kind='ORG'
      }
    }
  }
  return spans
}





