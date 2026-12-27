import {detect} from './detect.mjs'

const labels={PERSON:'Person',ORG:'Company',PLACE:'Place',ADDRESS:'Address',
  NAME:'Name',TERM:'Term',IP:'IP',ID:'ID',URL:'Link'}
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ'
function suffix(n){
  let value=''
  do {
    value=alphabet[n%alphabet.length]+value
    n=Math.floor(n/alphabet.length)
  } while(n||value.length<3)
  return value
}
const label=kind=>labels[kind] || kind[0]+kind.slice(1).toLowerCase()
const editable=new Set(['PERSON','ORG','ADDRESS','PLACE','NAME','TERM'])

export function createSession() {
  const seed=crypto.getRandomValues(new Uint16Array(1))[0] % alphabet.length**3
  const aliases=new Map(), originals=new Map(), identities=new Set(), overrides=new Map()

  function preview(text,terms,level='basic',learned=[]) {
    const pending=new Map()
    const dictionary=[terms,...identities,...overrides.keys()].join('\n')
    const spans=detect(text,dictionary,level,learned)
    const marks=[]
    const reserved=text.toUpperCase()
    const values=new Map()
    let output='', cursor=0, secrets=0, next=originals.size
    for(const {start,end,kind} of spans){
      output+=text.slice(cursor,start)
      cursor=end
      const offset=output.length
      if(kind==='SECRET'){
        secrets++
        output+='[REDACTED]'
        marks.push({start:offset,end:output.length,kind})
        continue
      }
      const value=text.slice(start,end)
      const forced=editable.has(kind)?overrides.get(value):undefined
      let entry=pending.get(value)??aliases.get(value)
      if(!entry||forced&&forced!==entry.kind){
        const category=forced||kind
        let alias
        do {
          alias=label(category)+'_'+suffix(seed+next++)
        } while(reserved.includes(alias.toUpperCase())||originals.has(alias.toUpperCase()))
        entry={alias,kind:category}
        pending.set(value,entry)
      }
      output+=entry.alias
      marks.push({start:offset,end:output.length,kind:entry.kind})
      if(editable.has(entry.kind))values.set(entry.alias,value)
    }
    output+=text.slice(cursor)
    return {output,marks,kinds:marks.map(m=>m.kind),count:spans.length,secrets,
      blocked:level==='strict'&&secrets>0,
      canRelabel:alias=>values.has(alias),
      relabel(alias,kind){
        if(values.has(alias)&&editable.has(kind))overrides.set(values.get(alias),kind)
      },
      remember(){
        for(const [value,entry] of pending){
          aliases.set(value,entry)
          originals.set(entry.alias.toUpperCase(),value)
          if(['PERSON','ORG','PLACE'].includes(entry.kind))identities.add(value)
        }
      }}
  }
  function restore(text) {
    return text.replace(/\b[A-Z]+_[A-Z]{3,}\b/gi,
      token=>originals.get(token.toUpperCase())??token)
  }
  return {preview,restore}
}

