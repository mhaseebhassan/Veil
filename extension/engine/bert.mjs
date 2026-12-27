// WordPiece offsets stay in the original JS string, including surrogate pairs.
export function pieces(text, vocab) {
  const out=[]
  for (const m of text.matchAll(/[\p{L}\p{M}\p{N}]+|[^\s]/gu)) {
    const word=m[0].normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
    const ids=[]
    let a=0
    while (a<word.length && word.length<=100) {
      let b=word.length
      while (b>a && !vocab.has((a?'##':'')+word.slice(a,b))) b--
      if (b===a) break
      ids.push(vocab.get((a?'##':'')+word.slice(a,b)))
      a=b
    }
    for (const id of a===word.length && ids.length ? ids : [100]) {
      out.push({id,start:m.index,end:m.index+m[0].length})
    }
  }
  return out
}

const baseLabels={5:'SECRET',15:'SECRET',23:'ID',27:'ORG',29:'SECRET',31:'PERSON',
  39:'SECRET',41:'ID',43:'SECRET',45:'ID',47:'SECRET',49:'SECRET'}
function vote(data,offset,n,cut) {
  let k=0
  for (let j=1;j<n;j++) if (data[offset+j]>data[offset+k]) k=j
  if (!k) return 0
  let total=0
  for (let j=0;j<n;j++) total+=Math.exp(data[offset+j]-data[offset+k])
  return 1/total>=cut ? k : 0
}

export async function classify(text,vocab,run) {
  const tokens=pieces(text,vocab)
  const spans=[]
  for (let at=0;at<tokens.length;at+=224) {
    const chunk=tokens.slice(at,at+256)
    const {logits,veil_logits}=await run([101,...chunk.map(t=>t.id),102])
    if(veil_logits.dims[2]!==4)throw Error('Model version mismatch')
    for (const [i,t] of chunk.entries()) {
      if ((at && i<16) || (i>=240 && at+256<tokens.length)) continue
      const j=i+1
      const base=vote(logits.data,j*51,51,.86)
      const custom=vote(veil_logits.data,j*4,4,.65)
      const original=baseLabels[base%2?base:base-1]
      const kind=original==='SECRET' ? original : ['','PERSON','ADDRESS','ORG'][custom] || original
      if (!kind) continue
      const last=spans.at(-1)
      const gap=last && text.slice(last.end,t.start)
      if (last?.kind===kind && (last.end>=t.start ||
          (gap.length<=4 && (kind==='ADDRESS'?/^[\s,.-]*$/:/^[ \t'-]*$/).test(gap)))) {
        last.end=t.end
      } else spans.push({start:t.start,end:t.end,kind})
    }
    if (at+256>=tokens.length) break
  }
  return spans
}

