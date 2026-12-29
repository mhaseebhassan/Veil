import {renderPreview} from './review.mjs'
import {createSession} from './session.mjs'
import {scan} from './engine/client.mjs'
import {levels, populateLevels, protectionKey, protectionLevel} from './protection.mjs'
const $=id=>document.getElementById(id)
const providers={ChatGPT:'https://chatgpt.com/',Claude:'https://claude.ai/new',Gemini:'https://gemini.google.com/app'}
let session=createSession(), draft, timer, version=0
let cached

populateLevels($('level'))
function loadLevel() {
  try {
    $('level').value = protectionLevel(localStorage.getItem(protectionKey($('provider').value)))
  } catch {
    $('level').value = 'balanced'
  }
}
loadLevel()
function restore(){
  $('result').textContent=session.restore($('reply').value)
  $('pasteReply').hidden=!!$('reply').value
  $('restoredCount').textContent=$('reply').value!==$('result').textContent?'Restored':$('reply').value?'No matching aliases':''
  $('copyReply').disabled=!$('result').textContent
}
function change(force=false){
  clearTimeout(timer)
  const current=++version
  const text=$('input').value,level=$('level').value,terms=$('terms').value
  const auto=$('mode').checked
  $('length').textContent=text?text.length+' characters':''
  $('matches').replaceChildren()
  $('feedback').classList.remove('warn')
  $('preview').dataset.empty=!auto&&!force?'Select Scan now to see the preview.':'Your masked prompt will appear here.'
  $('hint').textContent=levels[level].help
  $('scan').hidden=auto
  $('scan').disabled=!text.trim()
  $('example').hidden=!!text
  $('termsCount').textContent=terms.split('\n').filter(s=>s.trim()).length||''
  $('copy').disabled=$('open').disabled=true
  $('preview').replaceChildren()
  $('count').textContent=''
  $('feedback').textContent='Check the preview for missed details before sharing.'
  draft=null
  if(!text.trim()||(!auto&&!force))return
  $('count').textContent=level==='basic'?'Scanning…':'Scanning locally…'
  timer=setTimeout(async()=>{
    try{
      const learned = level === 'basic' ? [] : cached?.text === text ? cached.spans : await scan(text,level)
      if(current!==version)return
      if (level !== 'basic') cached = {text, spans:learned}
      draft=session.preview(text,terms,level,learned)
      renderPreview($('preview'),draft,()=>change(true))
      let cursor=0
      draft.marks.forEach(({sourceStart,sourceEnd,visible},i)=>{
        const mark=document.createElement('mark')
        mark.textContent=text.slice(sourceStart,sourceEnd)
        mark.classList.toggle('kept',!!visible)
        $('matches').append(text.slice(cursor,sourceStart),mark)
        cursor=sourceEnd
        const chip=$('preview').querySelectorAll('mark')[i]
        if(chip) for(const event of ['mouseenter','mouseleave','focusin','focusout']){
          chip.addEventListener(event,()=>mark.classList.toggle('active',event==='mouseenter'||event==='focusin'))
        }
      })
      $('matches').append(text.slice(cursor))
      $('input').onscroll()
      $('count').textContent=draft.count?draft.count+' masked':draft.marks.length?'Nothing masked':'No matches'
      if(draft.secrets){
        $('feedback').classList.add('warn')
        $('feedback').textContent='Remove possible credentials before sharing.'
        return
      }
      if(draft.marks.length) {
        $('feedback').textContent='Select a highlighted detail to edit it.'
      }
      $('copy').disabled=$('open').disabled=false
    }catch{
      if(current===version){
        $('count').textContent='Scan failed'
        $('feedback').textContent='Reload the page or select Basic for rules only.'
      }
    }
  },force?0:200)
}
for(const id of ['mode','input'])$(id).oninput=()=>change()
$('terms').oninput=()=>{
  $('terms').value.split('\n').forEach(session.maskSelection)
  change()
}
$('input').onscroll=()=>{$('matches').scrollTop=$('input').scrollTop}
$('input').onkeydown=e=>{
  if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();change(true)}
}
$('focus').onclick=()=>{
  const active=document.body.classList.toggle('focus-mode')
  $('focus').setAttribute('aria-pressed',String(active))
  $('focus').title=active?'Exit focus mode (Esc)':'Focus mode'
}
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('focus-mode')&&!document.querySelector('dialog[open],select:open'))$('focus').click()
})
$('explain').onclick=()=>{
  $('tryIt').hidden=!!$('input').value
  $('how').showModal()
}
$('tryIt').onclick=()=>{$('how').close();view(false);$('example').click();$('workspace').scrollIntoView()}
$('pasteReply').onclick=async()=>{
  const key=version
  try{
    const text=await navigator.clipboard.readText()
    if(key===version&&!$('reply').value&&!$('restore').hidden){$('reply').value=text;restore()}
  }catch{$('reply').focus();$('replyHint').textContent='Paste directly into the AI reply field.'}
}
$('level').onchange=()=>{
  try {
    localStorage.setItem(protectionKey($('provider').value), $('level').value)
  } catch {}
  change()
}
$('provider').onchange=()=>{
  loadLevel()
  change()
}
$('scan').onclick=()=>change(true)
$('example').onclick=()=>{
  $('input').value='Write a proposal for Ada Chen at MoonLake. The budget is $12,000. Send it to ada@example.org.'
  change(true)
}
$('mask').onclick=()=>{
  const input=$('input')
  const value=input.value.slice(input.selectionStart,input.selectionEnd).trim()
  if(!value||value.includes('\n')){
    $('feedback').textContent='Select a phrase on one line in your prompt first.'
    input.focus()
    return
  }
  session.maskSelection(value)
  $('terms').value=[...new Set([...$('terms').value.split('\n'),value].filter(Boolean))].join('\n')
  change(true)
}
$('reply').oninput=restore
async function transfer(open){
  if(!draft||draft.secrets)return
  const item=draft, key=version, provider=$('provider').value
  item.remember()
  try{
    await navigator.clipboard.writeText(item.output)
    if(key!==version)return
    restore()
    $('feedback').textContent=open?'Preview copied. Paste it into '+provider+' and review before sending.':'Preview copied. Choose Restore reply to put the original details back.'
    if(open)window.open(providers[provider],'_blank','noopener,noreferrer')
  }catch{
    if(key===version)$('feedback').textContent='Clipboard unavailable. Select the preview and copy manually.'
  }
}
$('copy').onclick=()=>transfer(false)
$('open').onclick=()=>transfer(true)
$('copyReply').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('result').textContent)
    $('copyReply').textContent='Copied originals'
    setTimeout(()=>$('copyReply').textContent='Copy restored text',2000)
  }catch{ $('result').focus() }
}
$('clear').onclick=()=>{
  $('confirm').returnValue=''
  $('confirm').showModal()
}
$('confirm').onclose=()=>{
  if($('confirm').returnValue!=='clear')return
  session=createSession()
  cached=undefined
  for(const field of document.querySelectorAll('textarea'))field.value=''
  change()
  restore()
  view(false)
}
change()


$('open').addEventListener('veil-remember',()=>{
  if(draft&&!draft.secrets){draft.remember();restore()}
})



function view(reply){
  $('protectTab').setAttribute('aria-pressed',String(!reply))
  $('restoreTab').setAttribute('aria-pressed',String(reply))
  $('workspace').classList.toggle('reply-mode',reply)
  $('protect').hidden=reply
  $('restore').hidden=!reply
  $('termsBox').hidden=reply||$('termsToggle').getAttribute('aria-expanded')!=='true'
  $('replyHint').hidden=!reply
  $(reply?'reply':'input').focus({preventScroll:true})
}
$('protectTab').onclick=()=>view(false)
$('restoreTab').onclick=()=>view(true)
$('termsToggle').onclick=()=>{
  const open=$('termsBox').hidden
  $('termsBox').hidden=!open
  $('termsToggle').setAttribute('aria-expanded',String(open))
  if(open)$('terms').focus()
}



