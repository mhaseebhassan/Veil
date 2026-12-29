import {readFileSync} from 'node:fs'
export const examples = JSON.parse(readFileSync(new URL('./fixtures/detection.json', import.meta.url)))

export function scoreDetection(examples, predictions) {
  const report = {missed:[], falseAlarms:[], wrongCategories:[]}
  for (const [index, {id, text, expected}] of examples.entries()) {
    const actual = new Map(predictions[index].map(span => [span.start + ':' + span.end, span]))
    let cursor = 0
    for (const [value, kind] of expected) {
      const start = text.indexOf(value, cursor)
      if (start < 0) throw new Error('Invalid expected span in ' + id)
      cursor = start + value.length
      const range = start + ':' + cursor
      const span = actual.get(range)
      if (!span) report.missed.push({id, value, kind})
      else if (span.kind !== kind) report.wrongCategories.push({id, value, expected:kind, actual:span.kind})
      actual.delete(range)
    }
    for (const {start, end, kind} of actual.values()) {
      report.falseAlarms.push({id, value:text.slice(start, end), kind})
    }
  }
  return report
}
