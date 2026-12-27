// Save a single appearance preference. Drafts and mappings never enter storage.
;(()=>{
  const key='veil.appearance'
  const modes=['system','light','dark']
  const media=matchMedia('(prefers-color-scheme:dark)')
  let mode='system'
  try { mode=localStorage.getItem(key)||mode } catch {}
  function apply(){
    if(!modes.includes(mode))mode='system'
    const root=document.documentElement
    root.dataset.theme=mode==='system'?(media.matches?'dark':'light'):mode
    root.dataset.appearance=mode
    const select=document.querySelector('#theme')
    if(select){
      select.value=mode
      select.title='Appearance · '+mode
    }
  }
  apply()
  media.addEventListener('change',apply)
  addEventListener('storage',e=>{
    if(e.key===key){mode=e.newValue;apply()}
  })
  addEventListener('DOMContentLoaded',()=>{
    const select=document.getElementById('theme')
    apply()
    select.onchange=()=>{
      mode=select.value
      apply()
      try{localStorage.setItem(key,mode)}catch{}
    }
  })
})()
