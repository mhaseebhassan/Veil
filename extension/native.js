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
  p { width:0; min-width:100%; margin:0; padding:5px 8px; font-size:12px; color:var(--muted) }
  p:empty,.mini p { display:none }
  @media (max-width:310px) {
    button { padding-inline:5px; gap:4px }
    .level { padding-inline:7px 9px; gap:8px }
    .collapse { min-width:25px }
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
  reader?.host.remove()
  reader = undefined
}

// Only the masked snapshot passes through this script. The extension frame
// requests originals directly from the worker, outside the provider's origin.
function followReply() {
  if (document.hidden) return
  const chat = nativeKey()
  if (!(inlineChats.get(chat) > Date.now())) return removeReader()
  const {latest,text} = latestReply()
  if (!latest || !/\[Chat [^\[\]\r\n]+\]/i.test(text)) return removeReader()
  if (reader?.latest !== latest || reader.chat !== chat || !reader.host.isConnected) {
    removeReader()
    const host = document.createElement('div')
    const frame = document.createElement('iframe')
    const id = crypto.randomUUID()
    frame.title = 'Veil restored reply'
    frame.allow = 'clipboard-write'
    frame.style.cssText = 'display:block;width:100%;height:0;border:0;color-scheme:normal'
    frame.src = chrome.runtime.getURL('reply.html') + '#' + id
    host.attachShadow({mode:'closed'}).append(frame)
    reader = {host,frame,id,latest,chat,text}
    latest.after(host)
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
    respond(true)
  }
})
setInterval(followReply, 500)

function invalidateDraft() {
  revision++
  reviewed = undefined
  notice('')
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
  notice(guarding ? 'Enter and Send scan first. Choose Mask to review before sending. ' + risk :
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
  box.classList.toggle('mini', minimized)
  mask.setAttribute('aria-label', minimized ? 'Expand Veil' : 'Mask draft with Veil')
  mask.title = minimized ? 'Expand Veil' : risk
  notice('')
  mask.focus({preventScroll:true})
  position()
}
box.append(row, info)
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
  if (anchor.top <= height + 2 * gap) {
    const send = only(site.send)?.getBoundingClientRect()
    if (send && send.top <= bottom + 72) bottom = Math.max(bottom, send.bottom)
  }
  const above = anchor.top > height + 2 * gap || anchor.top > innerHeight - bottom
  box.classList.toggle('above', above)
  const y = above ? anchor.top - height - gap : bottom + gap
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
  mask.disabled = tier.disabled = collapse.disabled = true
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
    if (text !== output.text) {
      replacing = true
      try {
        getSelection().selectAllChildren(editor)
        document.execCommand('insertText', false, output.text)
      } finally {
        replacing = false
      }
    }
    if (!current() || clean(editor.innerText) !== clean(output.text)) throw Error()
    lastPreview = {text:clean(output.text), path:location.pathname, until:Date.now()+120000}
    if (output.count || /\[Chat /i.test(output.text)) {
      for (const [chat,until] of inlineChats) if (until <= Date.now()) inlineChats.delete(chat)
      inlineChats.set(sessionKey,Date.now()+1800000)
    }
    reviewed = {text:editor.innerText, editor, count:output.count, until:lastPreview.until}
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
    mask.disabled = tier.disabled = collapse.disabled = false
  }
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
