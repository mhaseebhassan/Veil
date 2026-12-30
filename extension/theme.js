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
    const button=document.getElementById('theme')
    if(button){
      button.title=root.dataset.theme==='dark'?'Switch to light mode':'Switch to dark mode'
      button.setAttribute('aria-label',button.title)
    }
  }
  apply()
  media.addEventListener('change',apply)
  addEventListener('storage',e=>{
    if(e.key===key){mode=e.newValue;apply()}
  })
  addEventListener('DOMContentLoaded',()=>{
    const button=document.getElementById('theme')
    apply()
    if(!button)return
    button.onclick=()=>{
      mode=document.documentElement.dataset.theme==='dark'?'light':'dark'
      apply()
      try{localStorage.setItem(key,mode)}catch{}
    }
  })
})()
