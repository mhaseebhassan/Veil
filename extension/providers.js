// Top-frame content script. Selectors are intentionally provider-specific.
const providers = {
  'chatgpt.com': {
    name: 'ChatGPT',
    editor: '[data-composer-markdown][contenteditable="true"],#prompt-textarea[contenteditable="true"]',
    reply: '[data-chatgpt-assistant-response],[data-message-author-role="assistant"]',
    replyBody: '[data-response-body],.markdown',
    user: '[data-message-author-role="user"],[data-chatgpt-user-message]',
    send: 'button[data-composer-primary-action][aria-label="Send"],button[data-testid="send-button"],button#composer-submit-button[aria-label^="Send"]',
  },
  'gemini.google.com': {
    name: 'Gemini',
    editor: '[data-test-id="prompt-input"][contenteditable="true"],rich-textarea [contenteditable="true"],.ql-editor[contenteditable="true"]',
    reply: '[data-test-id="model-response"],model-response',
    replyBody: '[data-model-response-turn-id],message-content',
    user: 'user-query .query-text,user-query [data-test-id="query-text"]',
    send: 'button.send-button,button[aria-label="Send message"]',
  },
  'claude.ai': {
    name: 'Claude',
    editor: '[contenteditable="true"].ProseMirror,[contenteditable="true"][data-testid="chat-input"]',
    reply: '[data-testid="assistant-message"],.font-claude-response',
    replyBody: '[data-reply-words],.font-claude-response',
    user: '[data-testid="user-message"]',
    send: 'button[aria-label="Send message"],button[data-testid="send-button"]',
  },
}

const site = providers[location.hostname]
const pageId = crypto.randomUUID()
const route = () => pageId + location.pathname
const visible = (selector, root = document) => [...root.querySelectorAll(selector)]
  .filter(node => node.checkVisibility({checkOpacity:true, checkVisibilityCSS:true}) && node.getClientRects().length)
function only(selector) {
  const nodes = visible(selector)
  return nodes.length === 1 ? nodes[0] : null
}
const clean = text => text.replace(/\r/g, '').trim()
const latestReply = () => {
  const matches = visible(site.reply)
  const replies = matches.filter(node => !matches.includes(node.parentElement?.closest(site.reply)))
  const latest = replies.at(-1)
  const bodies = latest ? [...latest.querySelectorAll(site.replyBody)].filter(node =>
    node.hasAttribute('data-veil-masked-reply') || node.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) : []
  const topBodies = bodies.filter(node=>!bodies.includes(node.parentElement?.closest(site.replyBody)))
  const text = topBodies.length ? topBodies.map(node => node.innerText).filter(Boolean).join('\n\n') :
    latest?.innerText || ''
  return {text, count:replies.length, latest, body:topBodies.length===1?topBodies[0]:null}
}
const snapshot = () => {
  const {text,count} = latestReply()
  return {text,count}
}

let lastPreview
function insert(text) {
  const editor = only(site.editor)
  if (!editor || editor.textContent.trim()) {
    return {error:'Open one empty chat composer or use Copy preview.'}
  }
  editor.focus()
  if (document.activeElement !== editor || editor.textContent.trim()) {
    return {error:'Could not focus an empty composer.'}
  }
  document.execCommand('insertText', false, text)
  if (clean(editor.innerText) !== clean(text)) {
    return {error:'Check the site draft. Insertion may be incomplete.', touched:true}
  }
  lastPreview = {text:clean(text), until:Date.now()+120000, path:location.pathname}
  return {ok:true}
}

let watch
async function submit({text, route:expected}) {
  if (expected !== route() || !text?.trim() || document.hidden) {
    return {error:'Keep the selected chat visible.'}
  }
  const before = snapshot()
  const editor = only(site.editor)
  const result = insert(text)
  if (!result.ok) return result
  for (let i = 0; i < 15; i++) {
    await new Promise(resolve => setTimeout(resolve, 80))
    if (document.hidden || route() !== expected || only(site.editor) !== editor ||
        clean(editor.innerText) !== clean(text)) break
    const button = only(site.send)
    if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') continue
    if (/stop|cancel|voice|dictat/i.test(button.getAttribute('aria-label') || '')) break
    watch = {id:crypto.randomUUID(), before}
    button.click()
    return {ok:true, watch:watch.id}
  }
  return {error:'Auto-send stopped. Inspect the site draft before sending manually.', touched:true}
}
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!site || sender.id !== chrome.runtime.id) return
  if (message.action === 'status') {
    const containsPreview = !!lastPreview && lastPreview.until > Date.now() &&
      lastPreview.path !== location.pathname && document.body.innerText.includes(lastPreview.text)
    respond({containsPreview, name:site.name, route:route(), path:location.pathname,
      inlineKey:nativeKey(), ready:!!only(site.editor)})
    return
  }
  if (message.route && message.route !== route()) {
    respond({error:'Chat changed. Review again.'})
    return
  }
  if (message.action === 'submit') {
    submit(message).then(respond, () => respond({error:'Check the site before retrying.', touched:true}))
    return true
  }
  if (message.action === 'read') {
    const current = snapshot()
    if (message.watch) {
      if (watch?.id !== message.watch) return respond({error:'Reply tracking expired.'})
      if (current.count <= watch.before.count && current.text === watch.before.text) {
        return respond({text:''})
      }
    }
    respond({...current,inlineKey:nativeKey()})
  }
  if (message.action === 'insert') respond(insert(message.text))
})



