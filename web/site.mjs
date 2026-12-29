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
  $('copyReply').disabled=!$('result').textContent
}
function change(force=false){
  clearTimeout(timer)
  const current=++version
  const text=$('input').value,level=$('level').value,terms=$('terms').value
  const auto=$('mode').checked
  $('length').textContent=text?text.length+' characters':''
  $('input').style.flex='0 0 auto'
  $('input').style.height='auto'
  $('input').style.height=Math.min(370,$('input').scrollHeight)+'px'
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
      $('count').textContent=draft.count?draft.count+' masked':draft.marks.length?'Nothing masked':'No matches'
      if(draft.secrets){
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
for(const id of ['mode','input','terms'])$(id).oninput=()=>change()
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
  $('hint').textContent=reply?'Paste a reply from this session. Clearing or reloading removes your saved aliases.':levels[$('level').value].help
  $('feedback').textContent=reply?'':draft?.secrets?'Remove possible credentials before sharing.':'Check the preview for missed details before sharing.'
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



