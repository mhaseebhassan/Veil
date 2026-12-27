// Deliberately limited vocabulary. Never learn a list of training identities.
const cues = new Set(('to at for in is from by with dear mr mrs ms dr prof professor name address contact customer client manager owner patient employee colleague recipient student thanks regards sincerely hi hello hey email call ask send introduce ship deliver delivery live lives near meet met wrote said works and or on of as about the a an my i we our me us you this it your please write explain summarize how what can could would draft proposal letter help resume project company team street st lane ln road rd drive dr ave avenue way apartment apt suite unit box floor blvd boulevard court ct highway parkway plaza place terrace circle creek hill hills north south east west po zip city state postal pin id number username phone url world new york google chrome hello code learning thinking management design language source software html python markdown react native science studio explain artificial intelligence america united states help create tell summarize make give compare show home moved directions location').split(' '))

export function tokenize(text) {
  const tokens = []
  for (const m of text.matchAll(/https?:\/\/\S+|[\w.+-]+@[\w.-]+|\p{L}[\p{L}\p{M}]*|\d+|[^\s]/gu)) {
    const w = m[0], lower = w.toLowerCase()
    const shape = /^\d/.test(w) ? 'D' + Math.min(6,w.length) :
      w.includes('@') || w.includes('://') ? 'web' :
      /^\p{Lu}+$/u.test(w) ? (w.length === 2 ? 'US' : 'UP') :
      /^\p{Lu}/u.test(w) ? 'Cap' : /^\p{L}/u.test(w) ? 'low' :
      ',;:./|-#'.includes(w) ? w : 'other'
    tokens.push({start:m.index,end:m.index+w.length, shape,
      cue:cues.has(lower) ? lower : '', length:Math.min(w.length,9)})
  }
  return tokens
}

export function features(tokens,i,text) {
  const shape = j => tokens[i+j]?.shape || '_'
  const cue = j => tokens[i+j]?.cue || ''
  const a=shape(-2), b=shape(-1), c=shape(0), d=shape(1), e=shape(2)
  const line = i === 0 || text.slice(tokens[i-1].end,tokens[i].start).includes('\n')
  const f = ['bias','0'+c,'-1'+b,'+1'+d,'-2'+a,'+2'+e,'L'+tokens[i].length,
    'B'+b+c,'F'+c+d,'T'+b+c+d,'P'+a+b+c,'N'+c+d+e,'W'+a+b+c+d+e]
  if (line) f.push('start'+c,'start'+c+d)
  for (let j=-3;j<=3;j++) {
    if (cue(j)) f.push('q'+j+cue(j), 's'+j+cue(j)+c)
    if (j && /^D/.test(shape(j))) f.push('d'+j+c)
  }
  return f
}

