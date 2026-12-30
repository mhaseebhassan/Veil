// Keep all draft state in the extension's isolated world.
const bar = document.createElement('div')
bar.dataset.veilControl = 'true'
const shadow = bar.attachShadow({mode:'closed'})
const style = document.createElement('style')
style.textContent = `
  :host {
    all:initial;
    position:fixed;
    z-index:2147483646;
    width:max-content;
    max-width:calc(100vw - 16px);
    color-scheme:light;
    --ink:#211c24;
    --paper:#fffdf8;
    --muted:#625b65;
    --border:#dad4ca;
    --hover:#f5f0e9;
    --accent:#594873;
    --wash:#ece6dd;
    --switch:#746d79;
  }
  @media (prefers-color-scheme:dark) {
    :host {
      color-scheme:dark;
      --ink:#f6efe2;
      --paper:#1c1b1c;
      --muted:#bfb6c0;
      --border:#535153;
      --hover:#302c34;
      --accent:#c8badd;
      --wash:#383539;
      --switch:#776e80;
    }
  }
  * { box-sizing:border-box }
  aside {
    display:flex;
    flex-direction:column;
    padding:4px;
    font:13px/1.45 system-ui,sans-serif;
    color:var(--ink);
    background:var(--paper);
    border:1px solid var(--border);
    border-radius:12px;
    box-shadow:0 2px 5px #170f1e0b,0 5px 18px #170f1e0f;
  }
  .above { flex-direction:column-reverse }
  .controls { display:flex; flex-wrap:wrap; align-items:center; gap:3px }
  button,.level {
    display:inline-flex;
    align-items:center;
    justify-content:center;
    gap:6px;
    min-height:32px;
    padding:0 8px;
    color:inherit;
    background:none;
    border:0;
    border-radius:7px;
    font:550 12px/1.3 system-ui,sans-serif;
    cursor:pointer;
    touch-action:manipulation;
  }
  select { font:inherit; cursor:pointer }
  select:disabled,button:disabled { cursor:wait }
  button:hover:enabled,.level:hover { background:var(--hover) }
  button:focus-visible,.level:focus-within { outline:2px solid var(--accent); outline-offset:-1px }
  .mask { padding-left:5px; font-weight:650 }
  .mask svg { width:18px; height:18px; fill:currentColor }
  .level { position:relative; gap:10px; border:1px solid var(--border); padding-inline:9px 11px }
  .level::after {
    content:"";
    width:6px;
    height:6px;
    border:solid var(--muted);
    border-width:0 1.5px 1.5px 0;
    transform:translateY(-1px) rotate(45deg);
  }
  .level select { position:absolute; inset:0; margin:0; width:100%; height:100%; opacity:0 }
  .auto::before {
    content:"";
    display:block;
    width:24px;
    height:14px;
    border-radius:10px;
    background:radial-gradient(circle at 7px 50%,var(--paper) 4.5px,transparent 5px) var(--switch);
  }
  .auto[aria-checked=true] { color:var(--accent); background:var(--wash) }
  .auto[aria-checked=true]::before {
    background:radial-gradient(circle at 17px 50%,var(--paper) 4.5px,transparent 5px) var(--accent);
  }
  .collapse { min-width:30px; margin-left:auto; font-size:18px; color:var(--muted) }
  .mini .controls > :not(.mask),.mini .mask span { display:none }
  .mini .mask { padding:0 6px }
  .mini { padding:0; border-radius:9px }
  .review[aria-expanded=true] { background:var(--wash) }
  .findings { width:min(320px,calc(100vw - 30px)); padding:8px; border-block-start:1px solid var(--border) }
  .findings[hidden],.findings [hidden] { display:none }
  .findings ol { margin:6px 0; padding:0; list-style:none; max-height:min(168px,28vh); overflow:auto }
  .findings li { padding:5px 0; border-block-end:1px solid var(--border) }
  .findings label { display:flex; align-items:start; gap:6px; overflow-wrap:anywhere }
  .findings input { accent-color:var(--accent) }
  .findings small { display:block; color:var(--muted) }
  .findings .apply { color:var(--paper); background:var(--ink); margin-top:4px }
  .findings .apply:hover:enabled { background:var(--accent) }
  .findings .apply:disabled { opacity:.45 }
  p { width:0; min-width:100%; margin:0; padding:5px 8px; font-size:12px; color:var(--muted) }
  p:empty,.mini p { display:none }
  @media (max-width:390px) {
    button { padding-inline:5px; gap:4px }
    .level { padding-inline:7px 9px; gap:8px }
    .collapse { min-width:25px }
    .review span { display:none }
  }
  @media (min-width:285px) and (max-width:330px) {
    .controls { display:grid; grid-template-columns:54px 27px 82px 58px 25px }
    .controls > * { width:100%; min-width:0; white-space:nowrap }
    .controls .auto::before { width:19px }
    .controls .auto[aria-checked=true]::before {
      background:radial-gradient(circle at 13px 50%,var(--paper) 4.5px,transparent 5px) var(--accent);
    }
    .mini .controls { display:flex }
  }
  @media (forced-colors:active) {
    .auto::before { content:"Off"; width:auto; height:auto; background:none }
    .auto[aria-checked=true]::before { content:"On"; background:none }
    .mask svg { fill:CanvasText }
  }
`

const box = document.createElement('aside')
box.setAttribute('aria-label','Veil')
const row = document.createElement('div')
row.className = 'controls'
const info = document.createElement('p')
info.setAttribute('role','status')
const risk = 'The site can read this draft. For confidential text, use the Veil side panel.'

function button(className, text, action) {
  const control = document.createElement('button')
  control.type = 'button'
  control.className = className
  control.textContent = text
  control.addEventListener('click', event => {
    if (event.isTrusted) action()
  })
  row.append(control)
  return control
}

let noticeTimer
function notice(message, duration = 0) {
  clearTimeout(noticeTimer)
  info.textContent = message
  if (duration) noticeTimer = setTimeout(() => { info.textContent = '' }, duration)
}

const mask = button('mask', '', () => {
  if (box.classList.contains('mini')) setCollapsed(false)
  else protect(false)
})
const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
mark.setAttribute('aria-hidden','true')
mark.setAttribute('viewBox','0 0 96 96')
const path = document.createElementNS(mark.namespaceURI,'path')
path.setAttribute('d','M3 10H26L49 72L72 10H93L61 86H35Z')
mark.append(path)
const maskText = document.createElement('span')
maskText.textContent = 'Mask'
mask.append(mark, maskText)
mask.title = risk
mask.setAttribute('aria-label','Mask draft with Veil')
const reviewButton = button('review','Review',toggleReview)
reviewButton.innerHTML = '<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4h10M3 8h10M3 12h7" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><span>Review</span>'
reviewButton.setAttribute('aria-label','Review draft')
reviewButton.title = 'Review individual replacements'
reviewButton.setAttribute('aria-expanded','false')
reviewButton.setAttribute('aria-controls','veil-findings')
const reviewPanel = document.createElement('section')
reviewPanel.id = 'veil-findings'
reviewPanel.className = 'findings'
reviewPanel.hidden = true
reviewPanel.innerHTML = '<small role="status"></small><ol aria-label="Details to mask"></ol><button type="button" class="apply">Mask selected</button> <button type="button" class="undo" hidden>Undo masking</button>'
const reviewStatus = reviewPanel.querySelector('small')
const choices = reviewPanel.querySelector('ol')
const apply = reviewPanel.querySelector('.apply')
const undo = reviewPanel.querySelector('.undo')
let pendingReview, undoDraft, reviewTimer

function closeReview() {
  clearTimeout(reviewTimer)
  pendingReview = undefined
  undoDraft = undefined
  choices.replaceChildren()
  apply.hidden = undo.hidden = true
  reviewPanel.hidden = true
  reviewButton.setAttribute('aria-expanded','false')
}

function toggleReview() {
  if (scanning) return
  if (!reviewPanel.hidden) return closeReview()
  reviewPanel.hidden = false
  reviewButton.setAttribute('aria-expanded','true')
  queueReview(0)
}

function queueReview(delay=650) {
  clearTimeout(reviewTimer)
  pendingReview = undoDraft = undefined
  choices.replaceChildren()
  apply.hidden = undo.hidden = true
  if (reviewPanel.hidden) return
  reviewStatus.textContent = 'Checking draft…'
  reviewTimer = setTimeout(inspectDraft,delay)
}

async function inspectDraft() {
  if (document.hidden || scanning) return
  const editor = only(site.editor)
  const text = editor?.innerText
  if (!text?.trim()) {
    reviewStatus.textContent = 'Type a draft to review its details.'
    return
  }
  const key = nativeKey()
  const version = revision
  const current = () => !reviewPanel.hidden && version === revision &&
    editor === only(site.editor) && editor.innerText === text
  try {
    const response = await chrome.runtime.sendMessage({to:'inline',action:'inspect',key,text,level:tier.value})
    if (!current()) return
    if (!response?.marks) throw Error()
    pendingReview = {editor,text,key,version,id:response.id,total:response.marks.length}
    reviewStatus.textContent = response.blocked ? 'Remove possible credentials before sending.' :
      response.marks.length ? 'Choose what to mask.' : 'No matches found. Check the draft before sending.'
    for (const mark of response.marks) {
      const item = document.createElement('li')
      const label = document.createElement('label')
      const checkbox = document.createElement('input')
      checkbox.type = 'checkbox'
      checkbox.value = String(mark.offset)
      checkbox.checked = true
      checkbox.disabled = response.blocked
      const detail = document.createElement('span')
      const replacement = document.createElement('small')
      detail.textContent = mark.kind === 'SECRET' ? 'Possible credential' : text.slice(mark.sourceStart,mark.sourceEnd)
      replacement.textContent = mark.alias
      detail.append(replacement)
      label.append(checkbox,detail)
      item.append(label)
      choices.append(item)
    }
    apply.disabled = false
    apply.hidden = response.blocked || !response.marks.length
  } catch {
    if (current()) reviewStatus.textContent = 'Could not scan. Close Review and try again.'
  }
}

choices.addEventListener('change',()=>{ apply.disabled = !choices.querySelector('input:checked') })
function replaceDraft(editor, text) {
  editor.focus()
  if (document.activeElement !== editor) return false
  replacing = true
  try {
    getSelection().selectAllChildren(editor)
    document.execCommand('insertText',false,text)
  } finally {
    replacing = false
  }
  return clean(editor.innerText) === clean(text)
}

apply.addEventListener('click',async event=>{
  if (!event.isTrusted || !pendingReview) return
  const review = pendingReview
  const {editor,text,key,version,id} = review
  const offsets = [...choices.querySelectorAll('input:checked')].map(input=>Number(input.value))
  const current = () => pendingReview === review && revision === version && !document.hidden &&
    nativeKey() === key && editor === only(site.editor) && editor.innerText === text
  if (!offsets.length || !current()) return
  apply.disabled = true
  try {
    const result = await chrome.runtime.sendMessage({to:'inline',action:'applyReview',key,reviewId:id,offsets})
    if (!current()) return
    if (!result?.text || !replaceDraft(editor,result.text)) throw Error()
    rememberPreview(editor,key,result)
    undoDraft = {editor,text,masked:editor.innerText,version}
    pendingReview = undefined
    choices.replaceChildren()
    apply.hidden = true
    undo.hidden = false
    const remaining = review.total - result.count
    reviewStatus.textContent = result.count + ' masked.' +
      (remaining ? ' ' + remaining + ' left visible. Check before sending.' : ' Check before sending.')
  } catch {
    if (current()) reviewStatus.textContent = 'Review expired. Close Review and scan again.'
  }
})

undo.addEventListener('click',event=>{
  if (!event.isTrusted || !undoDraft) return
  const {editor,text,masked,version} = undoDraft
  if (editor !== only(site.editor) || editor.innerText !== masked || revision !== version) return
  if (replaceDraft(editor,text)) invalidateDraft()
})

const tierBox = document.createElement('label')
tierBox.className = 'level'
const selectedLevel = document.createElement('span')
selectedLevel.setAttribute('aria-hidden','true')
const tier = document.createElement('select')
tier.setAttribute('aria-label','Veil protection')
const levelNames = {basic:'Basic', balanced:'Balanced', strict:'Strict'}
tier.add(new Option('Basic · Contacts and numbers', 'basic'))
tier.add(new Option('Balanced · Names and companies too', 'balanced'))
tier.add(new Option('Strict · Dates, places and IDs too', 'strict'))
tierBox.append(selectedLevel, tier)
row.append(tierBox)

let guarding = false
let scanning = false
let revision = 0
let reviewed
let lastPath = location.pathname
let key = crypto.randomUUID()
const keys = new Map([[lastPath,key]])
let pendingConversation
const inlineChats = new Map()
let reader

function removeReader() {
  showMaskedReply(reader,true)
  reader?.host.remove()
  reader = undefined
}

function showMaskedReply(view, visible) {
  if (!view?.body) return
  if (visible && view.savedDisplay) {
    const {value,priority} = view.savedDisplay
    view.body.style.setProperty('display',value,priority)
    view.body.removeAttribute('data-veil-masked-reply')
    view.savedDisplay = undefined
  } else if (!visible && !view.savedDisplay) {
    view.savedDisplay = {value:view.body.style.getPropertyValue('display'),priority:view.body.style.getPropertyPriority('display')}
    view.body.setAttribute('data-veil-masked-reply','')
    view.body.style.setProperty('display','none','important')
  }
}

// Only the masked snapshot passes through this script. The extension frame
// requests originals directly from the worker, outside the provider's origin.
function followReply() {
  if (document.hidden) return
  const chat = nativeKey()
  if (!(inlineChats.get(chat) > Date.now())) return removeReader()
  const {latest,body,text} = latestReply()
  if (!latest || !/\[Chat [^\[\]\r\n]+\]/i.test(text)) return removeReader()
  if (reader?.latest !== latest || reader.body !== body || reader.chat !== chat || !reader.host.isConnected) {
    removeReader()
    const host = document.createElement('div')
    const frame = document.createElement('iframe')
    const id = crypto.randomUUID()
    frame.title = 'Veil restored reply'
    frame.allow = 'clipboard-write'
    frame.style.cssText = 'display:block;width:100%;height:0;border:0;color-scheme:normal'
    frame.src = chrome.runtime.getURL('reply.html') + '#' + id
    host.attachShadow({mode:'closed'}).append(frame)
    reader = {host,frame,id,latest,body,chat,text}
    ;(body ?? latest).after(host)
  } else if (reader.text !== text) {
    reader.text = text
    reader.frame.contentWindow?.postMessage('refresh',new URL(chrome.runtime.getURL('/')).origin)
  }
}
chrome.runtime.onMessage.addListener((message,sender,respond)=>{
  if (sender.id !== chrome.runtime.id) return
  if (message.action === 'discardReaders') {
    inlineChats.clear()
    removeReader()
    return
  }
  const currentChat = nativeKey()
  if (!reader || message.id !== reader.id || currentChat !== reader.chat) return
  if (message.action === 'readerText') respond({text:reader.text,key:reader.chat})
  if (message.action === 'readerSize') {
    reader.frame.style.height = Math.max(0,Math.min(340,message.height)) + 'px'
    showMaskedReply(reader,message.height<=0 || message.showMasked)
    respond(true)
  }
})
setInterval(followReply, 500)

function invalidateDraft() {
  revision++
  reviewed = undefined
  notice('')
  queueReview()
}

const tierKey = 'veil-level:' + site.name
let levelEdited = false
function applyDefault(value) {
  const level = Object.hasOwn(levelNames, value) ? value : 'balanced'
  if (tier.value !== level) invalidateDraft()
  tier.value = level
  selectedLevel.textContent = levelNames[level]
}
applyDefault('balanced')
chrome.storage.local.get(tierKey).then(saved => {
  if (!levelEdited) applyDefault(saved[tierKey])
}).catch(() => {})
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes[tierKey]) return
  levelEdited = true
  applyDefault(changes[tierKey].newValue)
})
tier.addEventListener('change', event => {
  if (!event.isTrusted) return
  levelEdited = true
  invalidateDraft()
  applyDefault(tier.value)
  chrome.storage.local.set({[tierKey]:tier.value}).catch(() => {
    notice('Could not save the protection level.')
  })
})

const toggle = button('auto', 'Auto', () => {
  guarding = !guarding
  revision++
  toggle.setAttribute('aria-checked',String(guarding))
  notice(guarding ? 'Enter and Send scan first. Choose Review to select details. ' + risk :
    'Auto off. Choose Mask before sending.', 7500)
})
toggle.setAttribute('role','switch')
toggle.setAttribute('aria-checked','false')
toggle.setAttribute('aria-label','Scan and send automatically')
toggle.title = 'Scan before Enter or Send. ' + risk

const collapse = button('collapse','−', () => {
  if (guarding) {
    notice('Turn Auto off before minimizing Veil.', 4500)
    return
  }
  setCollapsed(true)
})
collapse.setAttribute('aria-label','Minimize Veil')
collapse.title = 'Minimize Veil'

function setCollapsed(minimized) {
  if (minimized) closeReview()
  box.classList.toggle('mini', minimized)
  mask.setAttribute('aria-label', minimized ? 'Expand Veil' : 'Mask draft with Veil')
  mask.title = minimized ? 'Expand Veil' : risk
  notice('')
  mask.focus({preventScroll:true})
  position()
}
box.append(row, info, reviewPanel)
shadow.append(style, box)
document.documentElement.append(bar)

function nativeKey() {
  if (lastPath !== location.pathname) {
    pendingConversation = /^\/(new|app)?\/?$/.test(lastPath) &&
      /^\/(c|chat|app)\/[^/]+\/?$/.test(location.pathname) &&
      !keys.has(location.pathname) && lastPreview?.path === lastPath &&
      lastPreview.until > Date.now() && inlineChats.has(key)
      ? {from:lastPath, key, preview:lastPreview} : undefined
    lastPath = location.pathname
    closeReview()
    removeReader()
    key = keys.get(lastPath) ?? crypto.randomUUID()
    keys.set(lastPath,key)
    invalidateDraft()
  }
  // The provider can update the URL before it renders the first sent turn.
  if (pendingConversation) {
    const {from,key:previous,preview} = pendingConversation
    const normalize = value => value.replace(/\s+/g,' ').trim()
    const sent = [...document.querySelectorAll(site.user)].some(node =>
      normalize(node.innerText) === normalize(preview.text))
    if (preview.until <= Date.now()) pendingConversation = undefined
    else if (sent) {
      keys.delete(from)
      keys.set(lastPath,previous)
      key = previous
      pendingConversation = undefined
    }
  }
  return key
}

function position() {
  nativeKey()
  const editor = only(site.editor)
  const rect = editor?.getBoundingClientRect()
  if (!rect || rect.bottom < 0 || rect.top > innerHeight) {
    bar.style.display = 'none'
    return
  }
  bar.style.display = 'block'
  // Anchor outside the composer shell so the toolbar clears its attachment and Send buttons.
  const shell = editor.closest('[data-composer-body],form')?.getBoundingClientRect()
  const anchor = shell && shell.height < rect.height + 180 ? shell : rect
  const gap = 8
  const width = bar.offsetWidth
  const height = bar.offsetHeight
  let bottom = anchor.bottom
  const send = only(site.send)?.getBoundingClientRect()
  if (send && send.top <= bottom+72) bottom = Math.max(bottom,send.bottom)
  let above = anchor.top > height + 2 * gap || anchor.top > innerHeight - bottom
  let y = above ? anchor.top - height - gap : bottom + gap
  const answerRect = reader?.host.getBoundingClientRect()
  if (answerRect?.height && y < answerRect.bottom && y+height > answerRect.top) {
    const otherSide = above ? bottom+gap : anchor.top-height-gap
    if (otherSide >= gap && otherSide+height <= innerHeight-gap &&
        (otherSide+height <= answerRect.top || otherSide >= answerRect.bottom)) {
      above = !above
      y = otherSide
    } else if (answerRect.bottom+height+2*gap <= innerHeight) {
      above = false
      y = answerRect.bottom+gap
    }
  }
  box.classList.toggle('above', above)
  const x = Math.max(gap, Math.min(innerWidth - width - gap, anchor.right - width))
  bar.style.left = x + 'px'
  bar.style.top = Math.max(gap, Math.min(innerHeight - height - gap, y)) + 'px'
}
const resize = new ResizeObserver(position)
resize.observe(bar)
window.addEventListener('resize',position)
setInterval(position,400)
position()

// An edit followed by an undo must still cancel a pending send.
let replacing = false
window.addEventListener('input', event => {
  if (!replacing && event.target.closest?.(site.editor)) invalidateDraft()
}, true)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) invalidateDraft()
  else if (!reviewPanel.hidden) queueReview()
})
window.navigation?.addEventListener('currententrychange', invalidateDraft)

async function protect(submitNow) {
  const editor = only(site.editor)
  if (scanning || !editor) return
  const text = editor.innerText
  if (!text.trim()) {
    notice('Type a draft first. ' + risk, 6000)
    return
  }
  const sessionKey = nativeKey()
  pendingConversation = undefined
  const expected = route()
  const version = revision
  const level = tier.value
  const current = () => version === revision && !document.hidden && route() === expected &&
    level === tier.value && editor === only(site.editor)
  scanning = true
  mask.disabled = tier.disabled = collapse.disabled = reviewButton.disabled = true
  notice('Scanning locally…')
  try {
    const output = reviewed?.editor === editor && reviewed.text === text && reviewed.until > Date.now()
      ? reviewed
      : await chrome.runtime.sendMessage({to:'inline',action:'mask',text,key:sessionKey,level})
    if (!current() || editor.innerText !== text) throw Error()
    if (output?.blocked) {
      notice('Remove possible credentials before sending.')
      return
    }
    if (!output?.text) throw Error()
    editor.focus()
    if (!current() || document.activeElement !== editor || editor.innerText !== text) throw Error()
    if (text !== output.text && !replaceDraft(editor,output.text)) throw Error()
    if (!current() || clean(editor.innerText) !== clean(output.text)) throw Error()
    rememberPreview(editor,sessionKey,output)
    closeReview()
    if (!submitNow) {
      notice(output.count ? output.count + ' masked. Review the draft before sending.' :
        'No matches found. Review your draft before sending.', 6000)
      return
    }

    // Provider editors enable Send asynchronously after applying the replacement.
    for (let attempt = 0; attempt < 15; attempt++) {
      await new Promise(resolve => setTimeout(resolve, 80))
      if (!guarding || !current() || clean(editor.innerText) !== clean(output.text)) throw Error()
      const send = only(site.send)
      if (!send || send.disabled || send.getAttribute('aria-disabled') === 'true') continue
      if (/stop|cancel|voice|dictat/i.test(send.getAttribute('aria-label') || '')) throw Error()
      reviewed = undefined
      send.click()
      notice('Sent. Veil restores matching labels below the reply.', 5000)
      return
    }
    notice('Send unavailable. Check the draft on the site.')
  } catch {
    if (route() === expected && version === revision) notice('Stopped. Check your draft before trying again.')
  } finally {
    scanning = false
    mask.disabled = tier.disabled = collapse.disabled = reviewButton.disabled = false
  }
}

function rememberPreview(editor,key,output) {
  const until = Date.now()+120000
  lastPreview = {text:clean(output.text),path:location.pathname,until}
  for (const [chat,expiry] of inlineChats) if (expiry <= Date.now()) inlineChats.delete(chat)
  if (output.count || /\[Chat /i.test(output.text)) inlineChats.set(key,Date.now()+1800000)
  reviewed = {text:editor.innerText,editor,count:output.count,until}
}

function intercept(event) {
  if ((!guarding && !scanning) || !event.isTrusted || event.isComposing) return
  const keyboard = event.type === 'keydown'
  if (keyboard && (event.key !== 'Enter' || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey)) return
  if (!event.target.closest?.(keyboard ? site.editor : site.send)) return
  event.preventDefault()
  event.stopImmediatePropagation()
  if (guarding && !scanning && !event.repeat) protect(true)
}
window.addEventListener('keydown', intercept, true)
window.addEventListener('click', intercept, true)
