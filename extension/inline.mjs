import {applySelection, createSession} from './session.mjs'
import {scan} from './engine/client.mjs'

const sessions=new Map()
function expire() {
  for(const [key,s] of sessions) if(s.until<Date.now())sessions.delete(key)
}
setInterval(expire,60000)
async function processDraft({action,key,text,level,aliases,reviewId,offsets}) {
  expire()
  if(action==='clear'){ sessions.clear(); return {} }
  if(action==='restore'){
    const vault=sessions.get(key)?.vault
    if(Array.isArray(aliases))return {values:aliases.map(alias=>vault?.restore(alias)??alias)}
    return {text:vault?.restore(text)??text}
  }
  if(action==='applyReview'){
    const slot=sessions.get(key)
    const review=slot?.review
    if(!review || review.id!==reviewId || review.until<Date.now() || !Array.isArray(offsets))return {error:true}
    const {draft,text:source}=review
    if(draft.secrets)return {blocked:true}
    const available=new Set(draft.marks.map(mark=>mark.start))
    const selected=new Set(offsets.filter(offset=>available.has(offset)))
    if(!selected.size)return {error:true}
    slot.review=undefined
    draft.remember(selected)
    return {text:applySelection(source,draft.output,draft.marks,selected),count:selected.size}
  }
  if(action!=='mask'&&action!=='inspect')return {error:true}
  const slot=sessions.get(key)??{vault:createSession('Chat ')}
  sessions.set(key,slot)
  slot.until=Date.now()+1800000
  if(sessions.size>20)sessions.delete(sessions.keys().next().value)
  const operation = Symbol()
  slot.operation = operation
  const learned=await scan(text,level)
  if(sessions.get(key)!==slot || slot.operation!==operation)return {error:true}
  const draft=slot.vault.preview(text,'',level,learned)
  if(action==='inspect'){
    const id=crypto.randomUUID()
    slot.review={id,text,draft,until:Date.now()+120000}
    return {id,blocked:!!draft.secrets,marks:draft.marks.map(({start,end,sourceStart,sourceEnd,kind})=>({
      offset:start, sourceStart, sourceEnd, kind, alias:draft.output.slice(start,end),
    }))}
  }
  slot.review=undefined
  if(draft.secrets)return {blocked:true}
  draft.remember()
  return {text:draft.output,count:draft.count}
}
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if(message.to!=='engine'||sender.id!==chrome.runtime.id||sender.tab)return
  processDraft(message).then(respond,()=>respond({error:true}))
  return true
})
