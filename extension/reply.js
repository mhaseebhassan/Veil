const id=location.hash.slice(1)
const answer=document.querySelector('#answer')
const copy=document.querySelector('#copy')
const masked=document.querySelector('#masked')
let showMasked=false
const request=height=>chrome.runtime.sendMessage({to:'reader',id,height,showMasked}).catch(()=>null)
let version=0
async function update(){
  const current=++version
  const text=await request()
  if(current!==version)return
  document.body.hidden=!text
  answer.textContent=text||''
  copy.textContent='Copy'
  resize()
}
masked.onclick=()=>{
  showMasked=!showMasked
  masked.textContent=showMasked?'Show restored':'Show masked'
  masked.setAttribute('aria-pressed',String(showMasked))
  answer.hidden=copy.hidden=showMasked
  resize()
}
function resize(){
  request(document.body.hidden ? 0 : document.body.offsetHeight+14)
}
new ResizeObserver(resize).observe(document.body)
addEventListener('message',event=>{
  if(event.source===parent && event.data==='refresh')update()
})
copy.onclick=async()=>{
  try{
    await navigator.clipboard.writeText(answer.textContent)
    copy.textContent='Copied'
  }catch{
    getSelection().selectAllChildren(answer)
    copy.textContent='Use Ctrl/Cmd + C'
  }
}
update()
