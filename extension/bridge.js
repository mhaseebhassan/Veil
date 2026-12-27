// Only the user's click on the website's outgoing-preview control can start a handoff.
const openDraft=document.querySelector('#open')
if(openDraft && location.origin==='https://veil-by-haseeb.vercel.app'){
  openDraft.textContent='Open draft ↗'
  openDraft.addEventListener('click',async event=>{
    if(!event.isTrusted||openDraft.disabled)return
    event.preventDefault()
    event.stopImmediatePropagation()
    const preview=document.querySelector('#preview').textContent
    const provider=document.querySelector('#provider').value
    if(!preview.trim())return
    openDraft.dispatchEvent(new Event('veil-remember'))
    const status=document.querySelector('#feedback')
    status.textContent='Opening '+provider+'…'
    try {
      const result=await chrome.runtime.sendMessage({to:'draft',preview,provider})
      if(!result?.ok)throw Error()
      if(preview===document.querySelector('#preview').textContent)
        status.textContent='Draft inserted. Review and send in '+provider+'. Paste the reply here.'
    }catch{
      if(preview===document.querySelector('#preview').textContent)
        status.textContent='Check the new tab. If the draft is empty, copy the preview manually.'
    }
  },true)
}

