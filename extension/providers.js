// Top-frame content script. Selectors are intentionally provider-specific.
const providers = {
  'chatgpt.com': {
    name: 'ChatGPT',
    editor: '#prompt-textarea[contenteditable="true"]',
    reply: '[data-message-author-role="assistant"]',
    send: 'button[data-testid="send-button"],button#composer-submit-button[aria-label^="Send"]',
  },
  'gemini.google.com': {
    name: 'Gemini',
    editor: 'rich-textarea [contenteditable="true"],.ql-editor[contenteditable="true"]',
    reply: 'model-response',
    send: 'button.send-button,button[aria-label="Send message"]',
  },
  'claude.ai': {
    name: 'Claude',
    editor: '[contenteditable="true"].ProseMirror,[contenteditable="true"][data-testid="chat-input"]',
    reply: '[data-is-streaming] .font-claude-response,.font-claude-response,[data-testid="assistant-message"]',
    send: 'button[aria-label="Send message"],button[data-testid="send-button"]',
  },
}

const site = providers[location.hostname]
const pageId = crypto.randomUUID()
const route = () => pageId + location.pathname
const visible = selector => [...document.querySelectorAll(selector)]
  .filter(node => node.checkVisibility({checkOpacity:true, checkVisibilityCSS:true}) && node.getClientRects().length)
function only(selector) {
  const nodes = visible(selector)
  return nodes.length === 1 ? nodes[0] : null
}
const clean = text => text.replace(/\r/g, '').trim()
const snapshot = () => {
  const replies = visible(site.reply)
  return {text: replies.at(-1)?.innerText || '', count: replies.length}
}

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
  return {ok:true}
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (!site || sender.id !== chrome.runtime.id) return
  if (message.action === 'status') {
    respond({name:site.name, route:route(), path:location.pathname, ready:!!only(site.editor)})
    return
  }
  if (message.route && message.route !== route()) {
    respond({error:'Chat changed. Review again.'})
    return
  }
  if (message.action === 'read') respond(snapshot())
  if (message.action === 'insert') respond(insert(message.text))
})
