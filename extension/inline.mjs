import {createSession} from './session.mjs'
import {scan} from './engine/client.mjs'

const sessions=new Map()
function expire() {
  for(const [key,s] of sessions) if(s.until<Date.now())sessions.delete(key)
}
setInterval(expire,60000)
async function processDraft({action,key,text,level}) {
  expire()
  if(action==='clear'){ sessions.clear(); return {} }
  if(action==='restore')return {text:sessions.get(key)?.vault.restore(text)??text}
  if(action!=='mask')return {error:true}
  const slot=sessions.get(key)??{vault:createSession('Chat ')}
  sessions.set(key,slot)
  slot.until=Date.now()+1800000
  if(sessions.size>20)sessions.delete(sessions.keys().next().value)
  const learned=await scan(text,level)
  if(sessions.get(key)!==slot)return {error:true}
  const draft=slot.vault.preview(text,'',level,learned)
  if(draft.secrets)return {blocked:true}
  draft.remember()
  return {text:draft.output,count:draft.count}
}
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if(message.to!=='engine'||sender.id!==chrome.runtime.id||sender.tab)return
  processDraft(message).then(respond,()=>respond({error:true}))
  return true
})
