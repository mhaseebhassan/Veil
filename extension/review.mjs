const options={PERSON:'Person',ORG:'Company',PLACE:'Place',ADDRESS:'Address',TERM:'Private term'}
export function reviewMark(mark,draft,kind,redraw){
  const alias=mark.textContent
  if(!draft.canRelabel(alias))return
  mark.tabIndex=0
  mark.setAttribute('role','button')
  mark.setAttribute('aria-label','Change label for '+alias)
  mark.title='Change label'
  mark.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();mark.click()}
  }
  mark.onclick=()=>{
    const dialog=document.createElement('dialog')
    dialog.className='review'
    dialog.setAttribute('aria-label','Change label')
    const heading=document.createElement('h2')
    heading.textContent='Change label'
    const hint=document.createElement('p')
    hint.textContent='Choose a label for '+alias+'. The original stays masked.'
    dialog.append(heading,hint)
    for(const [key,label] of Object.entries(options)){
      const button=document.createElement('button')
      button.textContent=label
      button.setAttribute('aria-pressed',String(key===kind))
      button.onclick=()=>{
        dialog.close()
        if(!mark.isConnected)return
        draft.relabel(alias,key)
        redraw()
      }
      dialog.append(button)
    }
    const cancel=document.createElement('button')
    cancel.textContent='Cancel'
    cancel.onclick=()=>dialog.close()
    dialog.append(cancel)
    dialog.onclose=()=>dialog.remove()
    document.body.append(dialog)
    dialog.showModal()
  }
}
