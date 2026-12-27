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
  el('copy').disabled = !draft.output.trim()
}

function restore() {
  el('result').textContent = session.restore(el('reply').value)
}

el('prompt').oninput = el('terms').oninput = render
el('reply').oninput = restore
el('copy').onclick = async () => {
  const current = draft
  try {
    await navigator.clipboard.writeText(current.output)
    current.remember()
    render()
    restore()
    el('status').textContent = 'Preview copied. Paste it into your chat.'
  } catch {
    el('status').textContent = 'Copy failed. Focus Veil and retry.'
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
