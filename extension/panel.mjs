import {reviewMark} from './review.mjs'
import {scan} from './engine/client.mjs'
import {createSession} from './session.mjs'

const el = id => document.getElementById(id)
const auto = () => el('mode').value === 'auto'
const status = text => { el('status').textContent = text }
const policy = {
  basic: 'Masks contact details, amounts, links and private terms.',
  balanced: 'Masks contact details, amounts, English names and companies.',
  strict: 'Also masks places, dates, IDs and capitalized words. Blocks suspected credentials.',
}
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
  el('verb').textContent = auto() ? 'Send to ' + target?.name : 'Insert preview'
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

let generation=0
let cached
async function render() {
  const version=++generation
  status('')
  const level = el('level').value
  const terms = el('terms').value
  el('policy').textContent = policy[level] + (auto() ? ' Send immediately from Veil.' : ' Review and send on the site.')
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
  const names = {ORG:'Company', PERSON:'Person', TERM:'Private term', ID:'ID', IP:'IP', URL:'Link', SECRET:'Redaction'}
  const counts = new Map()
  let cursor = 0
  const preview = el('preview')
  for (const {start, end, kind} of draft.marks) {
    const mark = document.createElement('mark')
    mark.textContent = draft.output.slice(start, end)
    reviewMark(mark,draft,kind,render)
    preview.append(draft.output.slice(cursor, start), mark)
    cursor = end
    counts.set(kind, (counts.get(kind) || 0) + 1)
  }
  if (cursor < draft.output.length) preview.append(draft.output.slice(cursor))
  el('count').textContent = !draft.output.trim() ? '' : draft.count ? draft.count + ' masked' : 'No matches'
  el('findings').textContent = [...counts].map(([kind, n]) =>
    (names[kind] || kind[0] + kind.slice(1).toLowerCase()) + ' × ' + n).join('  ·  ')
  const blocked = draft.blocked || (auto() && draft.secrets > 0)
  el('warning').textContent = blocked ? 'Remove possible credentials to continue.' :
    draft.secrets ? 'Possible credential redacted. Check the remaining text.' : ''
  updateActions()
}

function restore() {
  el('result').textContent = session.restore(el('reply').value)
}

el('prompt').oninput = el('terms').oninput = render
el('level').onchange = render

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
    switchChat(next)
    connection(next)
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
  } finally {
    polling = false
  }
}

async function request(action, text) {
  const next = await activeChat()
  if (!target || target.route !== next.route) {
    switchChat(next)
    return {error:'Chat connected. Check the preview and try again.'}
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
    if(response.inlineKey && /_[A-Z]{3,}\b/i.test(response.text)){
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

for (const action of ['copy', 'insert']) el(action).onclick = async () => {
  if (busy || !draft || el(action).disabled) return
  const current = draft
  const submit = auto() && action === 'insert'
  busy = true
  revision++
  const controls = document.querySelectorAll('button, textarea, select')
  let message
  try {
    status(action === 'copy' ? 'Copying…' : submit ? 'Sending preview…' : 'Inserting preview…')
    for (const control of controls) control.disabled = true
    if (action === 'copy') {
      await navigator.clipboard.writeText(current.output)
      message = 'Preview copied. Paste it into your chat.'
    } else {
      stop()
      const response = await request(submit ? 'submit' : 'insert', current.output)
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









