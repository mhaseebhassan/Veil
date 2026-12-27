// Only interact with the top-level page on explicit panel requests.
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || location.origin !== 'https://chatgpt.com') return
  if (message.action === 'read') {
    const reply = [...document.querySelectorAll('[data-message-author-role="assistant"]')]
      .filter(node => node.getClientRects().length).at(-1)
    respond({text: reply?.innerText || ''})
    return
  }
  if (message.action !== 'insert') return
  const editors = document.querySelectorAll('#prompt-textarea[contenteditable="true"]')
  const editor = editors[0]
  if (editors.length !== 1 || !editor.getClientRects().length || editor.textContent.trim()) {
    respond({error: 'Open an empty ChatGPT composer or use Copy preview.'})
    return
  }
  editor.focus()
  if (document.activeElement !== editor || editor.textContent.trim()) {
    respond({error: 'Could not focus an empty composer.'})
    return
  }
  // Use a native editing operation so the page editor can update its state.
  document.execCommand('insertText', false, message.text)
  const clean = text => text.replace(/\r/g, '').trim()
  respond(clean(editor.innerText) === clean(message.text) ? {ok: true} :
    {error: 'Check the ChatGPT draft. Insertion could be incomplete.'})
})
