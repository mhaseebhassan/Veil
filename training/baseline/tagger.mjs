import {tokenize,features} from './features.mjs'

export function predict(text, weights, threshold=.65) {
  const tokens = tokenize(text)
  const spans = []
  for (const [i,t] of tokens.entries()) {
    let a=0,b=0
    for (const key of features(tokens,i,text)) {
      const pair=weights[key]
      if (pair) { a+=pair[0]; b+=pair[1] }
    }
    const p=Math.exp(a/100), q=Math.exp(b/100)
    const score=Math.max(p,q)/(1+p+q)
    const kind=p>q ? 'PERSON' : 'ADDRESS'
    const last=spans.at(-1)
    if (score < threshold) continue
    const gap=last && text.slice(last.end,t.start)
    if (last?.kind === kind && /^[\s.,'-]*$/.test(gap) && gap.length<=5) {
      last.end=t.end
    } else spans.push({start:t.start,end:t.end,kind})
  }
  return spans
}
