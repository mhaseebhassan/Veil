chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true})
let starting
async function inline(message) {
  if (!starting && !await chrome.offscreen.hasDocument()) {
    starting ??= chrome.offscreen.createDocument({
      url:'inline.html',reasons:['WORKERS'],
      justification:'Run the packaged privacy model in a dedicated worker for in-page drafting.'
    }).finally(()=>{ starting=undefined })
  }
  await starting
  return chrome.runtime.sendMessage({...message,to:'engine'})
}
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if (sender.id!==chrome.runtime.id || message.to!=='inline') return
  const panel=sender.url===chrome.runtime.getURL('panel.html')
  const provider=sender.frameId===0 && /^https:\/\/(chatgpt\.com|gemini\.google\.com|claude\.ai)\//.test(sender.url||'')
  if (message.action==='mask' ? !provider : !panel) return
  inline(message).then(respond,()=>respond({error:true}))
  return true
})

const destinations={ChatGPT:'https://chatgpt.com/',Claude:'https://claude.ai/new',Gemini:'https://gemini.google.com/app'}
async function openDraft(provider,preview){
  if(!Object.hasOwn(destinations,provider)||typeof preview!=='string'||!preview.trim())return {ok:false}
  const tab=await chrome.tabs.create({url:destinations[provider],active:true})
  for(let i=0;i<50;i++){
    await new Promise(resolve=>setTimeout(resolve,300))
    let state
    try{state=await chrome.tabs.sendMessage(tab.id,{action:'status'},{frameId:0})}
    catch{continue}
    if(state?.name!==provider)return {ok:false}
    if(!state.ready)continue
    if(!(await chrome.tabs.get(tab.id)).active)return {ok:false}
    return chrome.tabs.sendMessage(tab.id,{action:'insert',route:state.route,text:preview},{frameId:0})
  }
  return {ok:false}
}
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
  if(sender.id!==chrome.runtime.id||sender.frameId!==0||msg.to!=='draft'||
      !sender.url?.startsWith('https://veil-by-haseeb.vercel.app/'))return
  openDraft(msg.provider,msg.preview).then(respond,()=>respond({ok:false}))
  return true
})

