// Isolated world. Never put the original-to-alias table in page DOM.
const bar=document.createElement('div')
bar.dataset.veilControl='true'
const shadow=bar.attachShadow({mode:'closed'})
const style=document.createElement('style')
style.textContent=`
  :host{all:initial;position:fixed;z-index:2147483646;max-width:calc(100vw - 20px)}
  aside{color:#231d27;font:13px/1.4 system-ui;background:#fffdf8;border:1px solid #dcd4cf;border-radius:10px;box-shadow:0 3px 14px #24123c18;padding:4px;max-width:320px}
  div{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
  button,select{border:0;font:600 12px system-ui;padding:7px;border-radius:6px;cursor:pointer;background:#f4e8fc;color:#601590}
  button:hover{background:#e3d9ff}
  select{max-width:116px;text-overflow:ellipsis}
  button[aria-pressed=true]{background:#7424a6;color:white}
  button:focus-visible{outline:2px solid #5225b2}
  p{margin:4px 6px 6px;max-width:275px}
  p:empty{display:none}
  @media(prefers-color-scheme:dark){
    aside{background:#1b191e;border-color:#514958;color:#f6efe2}
    button,select{background:#32253c;color:#e0baff}
    button:hover{background:#432959}
    button[aria-pressed=true]{background:#c18af3;color:#200b2d}
  }
`
const box=document.createElement('aside')
const row=document.createElement('div')
const info=document.createElement('p')
info.setAttribute('role','status')
const risk='The site can read text as you type. Use the Veil panel for confidential drafts.'
function button(text,click){
  const b=document.createElement('button')
  b.textContent=text
  b.onclick=e=>{if(e.isTrusted)click()}
  row.append(b)
  return b
}
const mask=button('Veil · Mask',()=>protect(false))
mask.title=risk
const tier=document.createElement('select')
tier.setAttribute('aria-label','Veil protection')
for (const [value, label] of [
  ['basic','Basic · Contact details'],
  ['balanced','Balanced · Names and companies too'],
  ['strict','Strict · Dates, places and IDs too']
]) tier.add(new Option(label,value))
tier.value='balanced'
const tierKey='veil-level:'+site.name
let levelEdited=false
function applyDefault(value){
  tier.value=['basic','balanced','strict'].includes(value)?value:'balanced'
}
chrome.storage.local.get(tierKey).then(saved=>{
  if(!levelEdited)applyDefault(saved[tierKey])
}).catch(()=>{})
chrome.storage.onChanged.addListener((changes,area)=>{
  if(area==='local'&&changes[tierKey])applyDefault(changes[tierKey].newValue)
})
tier.addEventListener('change',event=>{
  if(!event.isTrusted)return
  levelEdited=true
  chrome.storage.local.set({[tierKey]:tier.value}).catch(()=>{
    info.textContent='Could not save the protection level.'
  })
})
row.append(tier)
let guarding=false, scanning=false, lastPath=location.pathname, key=crypto.randomUUID()
const keys=new Map([[lastPath,key]])
const toggle=button('Auto off',()=>{
  guarding=!guarding
  toggle.textContent=guarding?'Auto on':'Auto off'
  toggle.setAttribute('aria-pressed',String(guarding))
  info.textContent=guarding?'Enter and Send now scan first. '+risk:risk
})
toggle.setAttribute('aria-pressed','false')
const hide=button('×',()=>{
  if(guarding||scanning){info.textContent='Turn Auto off before hiding Veil.';return}
  bar.remove()
  clearInterval(timer)
})
hide.setAttribute('aria-label','Hide Veil on this page')
row.addEventListener('focusin',()=>{if(!info.textContent)info.textContent=risk})
box.append(row,info)
shadow.append(style,box)
document.documentElement.append(bar)

function nativeKey(){
  if(lastPath!==location.pathname){
    const moved=/^\/(new|app)?\/?$/.test(lastPath) && lastPreview?.path===lastPath &&
      lastPreview.until>Date.now() && document.body.innerText.includes(lastPreview.text)
    if(moved)keys.delete(lastPath)
    lastPath=location.pathname
    key=keys.get(lastPath)??(moved?key:crypto.randomUUID())
    keys.set(lastPath,key)
    info.textContent=''
  }
  return key
}
function position(){
  nativeKey()
  const editor=only(site.editor)
  const rect=editor?.getBoundingClientRect()
  bar.style.display=rect && rect.bottom>0 && rect.top<innerHeight?'block':'none'
  if(!rect)return
  bar.style.right=Math.max(10,Math.min(innerWidth-bar.offsetWidth-10,innerWidth-rect.right))+'px'
  bar.style.top=(rect.top>bar.offsetHeight+18 ? rect.top-bar.offsetHeight-10 : Math.min(innerHeight-bar.offsetHeight-8,rect.bottom+10))+'px'
}
const timer=setInterval(position,400)
position()

async function protect(submitNow){
  const editor=only(site.editor)
  if(scanning||!editor)return
  const text=editor.innerText
  if(!text.trim()){info.textContent='Type a draft first. '+risk;return}
  const expected=route()
  const level=tier.value
  scanning=true
  tier.disabled=true
  info.textContent='Scanning locally…'
  try{
    const output=await chrome.runtime.sendMessage({to:'inline',action:'mask',text,key:nativeKey(),level})
    if(output?.blocked){info.textContent='Remove possible credentials before sending.';return}
    if(!output?.text)throw Error()
    if(document.hidden||route()!==expected||editor!==only(site.editor)||editor.innerText!==text)throw Error()
    editor.focus()
    if(document.activeElement!==editor||editor.innerText!==text)throw Error()
    if(text!==output.text){
      const selection=getSelection()
      selection.selectAllChildren(editor)
      document.execCommand('insertText',false,output.text)
    }
    if(clean(editor.innerText)!==clean(output.text))throw Error()
    lastPreview={text:clean(output.text),path:location.pathname,until:Date.now()+120000}
    info.textContent=output.count+' masked. Check the draft. '+risk
    if(submitNow&&guarding){
      await new Promise(resolve=>setTimeout(resolve,140))
      const send=only(site.send)
      if(!guarding||document.hidden||expected!==route()||only(site.editor)!==editor||
         clean(editor.innerText)!==clean(output.text)||!send||send.disabled||
         send.getAttribute('aria-disabled')==='true'||/stop|cancel|voice/i.test(send.ariaLabel||''))throw Error()
      send.click()
      info.textContent='Send clicked. Read the restored reply in Veil.'
    }
  }catch{info.textContent='Stopped. Check your draft and use the Veil panel if needed.'}
  finally{scanning=false;tier.disabled=false}
}

function intercept(event){
  if(!guarding||!event.isTrusted||event.isComposing)return
  const keyboard=event.type==='keydown'
  if(keyboard&&(event.key!=='Enter'||event.shiftKey||event.altKey||event.ctrlKey||event.metaKey))return
  const target=keyboard?site.editor:site.send
  if(!event.target.closest?.(target))return
  event.preventDefault()
  event.stopImmediatePropagation()
  if(!event.repeat)protect(true)
}
window.addEventListener('keydown',intercept,true)
window.addEventListener('click',intercept,true)


