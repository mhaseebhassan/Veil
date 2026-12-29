import {renderPreview} from './review.mjs'
import {scan} from './engine/client.mjs'
import {categoryLabels, createSession} from './session.mjs'
import {levels, populateLevels, protectionKey, protectionLevel, sendImmediatelyKey} from './protection.mjs'

const el = id => document.getElementById(id)
const auto = () => el('mode').value === 'auto'
const status = text => { el('status').textContent = text }
const preferences = await chrome.storage.local.get(null).catch(() => ({}))
let settingsProvider
populateLevels(el('level'))
el('level').value = protectionLevel(preferences[protectionKey()])
el('sendImmediately').checked = preferences[sendImmediatelyKey] === true

function savePreference(key, value) {
  preferences[key] = value
  chrome.storage.local.set({[key]:value}).catch(() => status('Could not save your preference on this device.'))
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return
  for (const [key, change] of Object.entries(changes)) preferences[key] = change.newValue
  const level = protectionLevel(preferences[protectionKey(settingsProvider)])
  if (level !== el('level').value) {
    el('level').value = level
    render()
  }
  el('sendImmediately').checked = preferences[sendImmediatelyKey] === true
  updateActions()
})
let session = createSession()
let draft
let connected = false
let ready = false

function updateActions() {
  const blocked = !draft?.output.trim() || draft.blocked || (auto() && draft.secrets > 0)
  el('insert').hidden = !ready
  el('insert').disabled = busy || blocked || !ready
  el('copy').disabled = busy || blocked
  el('read').hidden = !connected || !!watch
  el('sendPreference').hidden = !auto()
  el('verb').textContent = auto() ? (needsReview() ? 'Review for ' : 'Send to ') + target?.name : 'Insert preview'
  el('preview').dataset.empty = ready ? 'Check what the site will receive here.' : 'Your outgoing text will appear here.'
  el('result').dataset.empty = watch ? 'Waiting for the next reply…' :
    connected ? 'Original names and details will reappear here.' : 'Paste a masked reply below to restore it.'
}

function connection(next) {
  const label = next?.name || 'Copy only'
  if (el('provider').textContent === label && connected === !!next && ready === !!next?.ready) return
  connected = !!next
  ready = !!next?.ready
  el('provider').textContent = label
  el('connection').textContent = ready ? '' : connected ?
    'No editor found. Open a chat or copy the preview.' :
    'Open ChatGPT, Claude or Gemini to insert a prompt. You can still copy the preview.'
  updateActions()
}

function selectProvider(name) {
  if (name === settingsProvider) return false
  settingsProvider = name
  const level = protectionLevel(preferences[protectionKey(name)])
  if (el('level').value === level) return false
  el('level').value = level
  return true
}

function needsReview(item = draft) {
  return !el('sendImmediately').checked && !!item?.marks.length
}

let generation=0
let cached
async function render() {
  const version=++generation
  status('')
  const level = el('level').value
  const terms = el('terms').value
  el('policy').textContent = levels[level].help
  el('termCount').textContent = terms.split('\n').filter(t => t.trim()).length || ''

  draft = null
  el('insert').disabled = el('copy').disabled = true
  el('preview').textContent = el('findings').textContent = el('count').textContent = ''
  try {
    const text = el('prompt').value
    let learned=[]
    el('warning').textContent = ''
    if (level !== 'basic' && text.trim()) {
      if (cached?.text !== text) {
        el('count').textContent = 'Scanning locally…'
        await new Promise(resolve=>setTimeout(resolve,160))
        if (version !== generation) return
        const spans=await scan(text,level)
        if (version !== generation) return
        cached={text,spans}
      }
      learned=cached.spans
    }
    draft = session.preview(text, terms, level, learned)
  } catch {
    if (version !== generation) return
    el('count').textContent = ''
    el('warning').textContent = 'Local scan failed. Reload Veil or choose Basic for rules only.'
    return
  }
  const counts = new Map()
  renderPreview(el('preview'), draft, render)
  for (const {kind, visible} of draft.marks) {
    const label = visible ? 'Kept visible' : categoryLabels[kind] ?? 'Redaction'
    counts.set(label, (counts.get(label) || 0) + 1)
  }
  el('count').textContent = !draft.output.trim() ? '' : draft.count ? draft.count + ' masked' :
    draft.marks.length ? 'Nothing masked' : 'No matches'
  el('findings').textContent = [...counts].map(([label, n]) => label + ' × ' + n).join('  ·  ')
  const blocked = draft.blocked || (auto() && draft.secrets > 0)
  el('warning').textContent = blocked ? 'Remove possible credentials to continue.' :
    draft.secrets ? 'Possible credential redacted. Check the remaining text.' : ''
  updateActions()
}

function restore() {
  el('result').textContent = session.restore(el('reply').value)
}

el('prompt').oninput = el('terms').oninput = render
el('level').onchange = () => {
  savePreference(protectionKey(settingsProvider), el('level').value)
  render()
}
el('sendImmediately').onchange = () => {
  savePreference(sendImmediatelyKey, el('sendImmediately').checked)
  updateActions()
}

const sessions = new Map()
let target, watch, busy = false, polling = false, revision = 0
let pending
const fields = ['prompt', 'terms', 'reply']
const send = (tab, message) => chrome.tabs.sendMessage(tab, message, {frameId:0})
async function activeChat() {
  const [tab] = await chrome.tabs.query({active:true, currentWindow:true})
  const info = await send(tab.id, {action:'status'})
  return {...info, tab:tab.id}
}

function stop() {
  watch = undefined
  el('live').textContent = ''
  el('stop').hidden = true
  updateActions()
}
el('stop').onclick = stop
el('mode').onchange = () => { stop(); render() }
el('reply').oninput = () => { stop(); restore() }

function switchChat(next) {
  if (target?.route === next.route) return
  // A first turn often changes /new to a conversation URL without reloading.
  const created = target && pending && pending.until > Date.now() &&
    target.route === pending.route && target.tab === next.tab &&
    next.route.slice(0,36) === target.route.slice(0,36) &&
    /^\/(new|app)?\/?$/.test(target.path) && /^\/(c|chat|app)\/[^/]+/.test(next.path) &&
    !sessions.has(next.route) && next.containsPreview
  if (target && !created) {
    sessions.set(target.route, {session, values:fields.map(id => el(id).value)})
    if (sessions.size > 10) sessions.delete(sessions.keys().next().value)
    const saved = sessions.get(next.route)
    sessions.delete(next.route)
    session = saved?.session ?? createSession()
    fields.forEach((id,i) => { el(id).value = saved?.values[i] ?? '' })
    stop()
    render()
    restore()
    status('Chat changed. Review this session before sending.')
  }
  pending = undefined
  target = next
}

async function refresh() {
  if (busy || polling) return
  polling = true
  const version = revision
  try {
    const next = await activeChat()
    if (busy || version !== revision) return
    const levelChanged = selectProvider(next.name)
    const chatChanged = target && target.route !== next.route
    switchChat(next)
    connection(next)
    if (levelChanged && !chatChanged) render()
    if (!watch) return
    if (Date.now() > watch.until) {
      stop()
      status('Live reading ended. Read latest reply to refresh.')
      return
    }
    const id = watch.id
    const response = await send(next.tab, {action:'read', route:next.route, watch:id})
    if (id !== watch?.id || busy || version !== revision) return
    if (response.error) { stop(); status(response.error); return }
    if (response.text && response.text !== el('reply').value) {
      el('reply').value = response.text
      restore()
      el('live').textContent = 'Live'
    }
  } catch {
    if (busy || version !== revision) return
    if (watch) stop()
    connection()
    if (selectProvider()) render()
  } finally {
    polling = false
  }
}

async function request(action, text, expected = target) {
  const next = await activeChat()
  if (!expected || expected.route !== next.route || expected.tab !== next.tab) {
    selectProvider(next.name)
    switchChat(next)
    connection(next)
    return {error:'Chat changed. Review the preview and try again.'}
  }
  return send(next.tab, {action, route:next.route, text})
}

el('read').onclick = async () => {
  const active = session
  stop()
  try {
    const response = await request('read')
    if (session !== active) return
    if (!response.text) throw new Error()
    el('reply').value = response.text
    restore()
    if(response.inlineKey && /\[Chat /i.test(response.text)){
      const local=await chrome.runtime.sendMessage({to:'inline',action:'restore',key:response.inlineKey,text:response.text})
      if(session!==active||el('reply').value!==response.text)return
      if(local?.text)el('result').textContent=session.restore(local.text)
    }
    el('result').focus()
    status('Latest reply imported.')
  } catch {
    el('raw').open = true
    el('reply').focus()
    status('No reply found. Paste a reply to restore it.')
  }
}

async function transfer(action, current, expected) {
  if (busy || current !== draft || el(action).disabled) return
  const submit = auto() && action === 'insert'
  busy = true
  revision++
  const controls = document.querySelectorAll('button, textarea, select, #sendImmediately')
  let message
  try {
    status(action === 'copy' ? 'Copying…' : submit ? 'Sending preview…' : 'Inserting preview…')
    for (const control of controls) control.disabled = true
    if (action === 'copy') {
      await navigator.clipboard.writeText(current.output)
      message = 'Preview copied. Paste it into your chat.'
    } else {
      stop()
      const response = await request(submit ? 'submit' : 'insert', current.output, expected)
      if (!response.ok) {
        if (response.touched) current.remember()
        message = response.error
        return
      }
      pending = {route:target.route, until:Date.now() + 120000}
      message = 'Check the draft and send on the site.'
      if (submit) {
        watch = {id:response.watch, until:Date.now() + 180000}
        el('stop').hidden = false
        el('read').hidden = true
        el('live').textContent = 'Reading'
        el('reply').value = ''
        el('prompt').value = ''
        message = 'Send clicked. Check the site for delivery.'
      }
    }
    current.remember()
  } catch {
    message = action === 'insert' ? 'Check the site before retrying. Reload the chat or copy manually.' : 'Copy failed. Focus Veil and retry.'
  } finally {
    busy = false
    for (const control of controls) control.disabled = false
    render()
    restore()
    status(message)
    if (watch && submit) el('prompt').focus()
  }
}

const confirmSend = el('confirmSend')
let review
el('copy').onclick = () => transfer('copy', draft, target)
el('insert').onclick = () => {
  if (!draft || el('insert').disabled) return
  if (!auto() || !needsReview()) {
    transfer('insert', draft, target)
    return
  }
  review = {draft, target}
  confirmSend.returnValue = ''
  el('sendHint').textContent = 'Veil found ' + draft.marks.length + ' detail' +
    (draft.marks.length === 1 ? '' : 's') + '. Check the text below before sending.'
  el('sendPreview').textContent = draft.output
  el('sendConfirm').textContent = 'Send to ' + target.name
  confirmSend.showModal()
}
confirmSend.onclose = () => {
  const reviewed = review
  review = undefined
  el('sendPreview').textContent = ''
  if (confirmSend.returnValue !== 'send') return
  if (!reviewed || reviewed.draft !== draft || !ready || !auto() ||
      reviewed.target.route !== target?.route || reviewed.target.tab !== target?.tab) {
    status('The draft or chat changed. Review it again before sending.')
    return
  }
  transfer('insert', reviewed.draft, reviewed.target)
}

const confirmClear = el('confirmClear')
el('clear').onclick = () => {
  confirmClear.returnValue = ''
  confirmClear.showModal()
}
confirmClear.onclose = () => {
  if (confirmClear.returnValue !== 'erase') return
  el('prompt').focus()
  revision++
  sessions.clear()
  chrome.runtime.sendMessage({to:'inline',action:'clear'}).catch(()=>{})
  cached=undefined
  pending = undefined
  stop()
  session = createSession()
  for (const field of document.querySelectorAll('textarea')) field.value = ''
  render()
  restore()
  status('All panel sessions cleared. Clipboard unchanged.')
}
render()
refresh()
setInterval(refresh, 500)

el('mask').onclick = () => {
  const field = el('prompt')
  const term = field.value.slice(field.selectionStart, field.selectionEnd).trim()
  if (!term || term.includes('\n')) {
    status('Select a word or phrase in your prompt first.')
    field.focus()
    return
  }
  const terms = el('terms')
  terms.value = [...new Set([...terms.value.split('\n'), term].filter(Boolean))].join('\n')
  render()
  status('Added to private terms for this chat.')
}









