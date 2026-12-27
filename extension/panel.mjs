import {createSession} from './session.mjs'

const el = id => document.getElementById(id)
const auto = () => el('mode').value === 'auto'
const status = text => { el('status').textContent = text }
const policy = {
  basic: 'Structured data, credentials and private terms.',
  balanced: 'Basic plus English names and companies.',
  strict: 'Balanced plus places, dates, IDs and capitalized words. Blocks detected secrets.',
}
let session = createSession()
let draft

function render() {
  status('')
  const level = el('level').value
  const terms = el('terms').value
  el('policy').textContent = policy[level] + (auto() ? ' One click sends the preview.' : ' You send on the site.')
  el('termCount').textContent = terms.split('\n').filter(t => t.trim()).length || ''
  el('insert').textContent = auto() ? 'Send preview' : 'Insert preview'
  draft = null
  el('insert').disabled = el('copy').disabled = true
  el('preview').textContent = el('findings').textContent = el('count').textContent = ''
  try {
    draft = session.preview(el('prompt').value, terms, level)
  } catch {
    el('warning').textContent = 'Scan failed. Shorten the draft and try again.'
    return
  }
  el('preview').textContent = draft.output
  el('count').textContent = draft.count + ' masked'
  for (const kind of new Set(draft.kinds)) {
    const chip = document.createElement('span')
    chip.textContent = kind.toLowerCase() + ' × ' + draft.kinds.filter(k => k === kind).length
    el('findings').append(chip)
  }
  const blocked = draft.blocked || (auto() && draft.secrets > 0)
  el('warning').textContent = blocked ? 'Remove possible credentials to continue.' :
    draft.secrets ? 'Possible credential redacted. Check the remaining text.' : ''
  el('insert').disabled = el('copy').disabled = blocked || !draft.output.trim()
}

function restore() {
  el('result').textContent = session.restore(el('reply').value)
}

el('prompt').oninput = el('terms').oninput = render
el('level').onchange = render
el('mode').onchange = render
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
    status('Latest reply imported.')
  } catch {
    status('No reply found. Paste the reply below.')
  }
}

for (const action of ['copy', 'insert']) el(action).onclick = async () => {
  const current = draft
  try {
    for (const control of document.querySelectorAll('button, textarea, select')) control.disabled = true
    if (action === 'copy') await navigator.clipboard.writeText(current.output)
    else {
      const response = await request({action, text: current.output})
      if (!response.ok) {
        if (response.touched) current.remember()
        status(response.error)
        return
      }
    }
    current.remember()
    render()
    restore()
    status(action === 'insert' ? 'Check the draft and send on the site.' : 'Preview copied. Paste it into your chat.')
  } catch {
    status(action === 'insert' ? 'Reload a supported chat or use Copy preview.' : 'Copy failed. Focus Veil and retry.')
  } finally {
    for (const control of document.querySelectorAll('button, textarea, select')) control.disabled = false
  }
}
el('clear').onclick = () => {
  session = createSession()
  for (const field of document.querySelectorAll('textarea')) field.value = ''
  render()
  restore()
  status('Session cleared. Clipboard unchanged.')
}
render()
