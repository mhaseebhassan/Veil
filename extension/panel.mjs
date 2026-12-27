import {createSession} from './session.mjs'

const el = id => document.getElementById(id)
let session = createSession()
let draft

function render() {
  el('status').textContent = ''
  draft = session.preview(el('prompt').value, el('terms').value)
  el('preview').textContent = draft.output
  el('count').textContent = draft.count + ' masked'
  el('warning').textContent = draft.secrets ? 'Possible secret removed permanently from preview. Check the remaining text.' : ''
  el('insert').disabled = el('copy').disabled = !draft.output.trim()
}

function restore() {
  el('result').textContent = session.restore(el('reply').value)
}

el('prompt').oninput = el('terms').oninput = render
el('reply').oninput = restore
async function request(message) {
  const [tab] = await chrome.tabs.query({active: true, currentWindow: true})
  return chrome.tabs.sendMessage(tab.id, message, {frameId: 0})
}

el('read').onclick = async () => {
  const active = session
  try {
    const response = await request({action: 'read'})
    if (session !== active) return
    if (!response.text) throw new Error()
    el('reply').value = response.text
    restore()
    el('status').textContent = 'Latest reply imported.'
    el('result').scrollIntoView({block: 'nearest'})
  } catch {
    el('status').textContent = 'No reply found. Paste the reply below.'
  }
}

for (const action of ['copy', 'insert']) el(action).onclick = async () => {
  const current = draft
  try {
    for (const control of document.querySelectorAll('button, textarea')) control.disabled = true
    if (action === 'copy') await navigator.clipboard.writeText(current.output)
    else {
      const response = await request({action, text: current.output})
      if (!response.ok) {
        el('status').textContent = response.error
        return
      }
    }
    current.remember()
    render()
    restore()
    el('status').textContent = action === 'insert' ? 'Check the draft in ChatGPT, then send there.' : 'Preview copied. Paste it into your chat.'
  } catch {
    el('status').textContent = action === 'insert' ? 'Open or reload ChatGPT, or use Copy preview.' : 'Copy failed. Focus Veil and retry.'
  } finally {
    for (const control of document.querySelectorAll('button, textarea')) control.disabled = false
  }
}
el('clear').onclick = () => {
  session = createSession()
  for (const field of document.querySelectorAll('textarea')) field.value = ''
  render()
  restore()
  el('status').textContent = 'Session cleared. Clipboard unchanged.'
}
render()

