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
