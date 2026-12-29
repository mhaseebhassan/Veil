import {categoryLabels} from './session.mjs'

const editableCategories = ['PERSON', 'ORG', 'PLACE', 'ADDRESS', 'TERM']

export function renderPreview(preview, draft, redraw) {
  const fragment = document.createDocumentFragment()
  let cursor = 0
  for (const mark of draft.marks) {
    const highlight = document.createElement('mark')
    const text = draft.output.slice(mark.start, mark.end)
    const entry = draft.getEdit(mark.start)
    if (entry) {
      const button = document.createElement('button')
      button.type = 'button'
      button.textContent = text
      button.setAttribute('aria-label', (mark.visible ? 'Mask again: ' : 'Edit replacement: ') + text)
      button.addEventListener('click', () => editReplacement(draft, mark.start, entry, button, redraw))
      highlight.append(button)
      if (mark.visible) highlight.classList.add('kept')
    } else {
      highlight.textContent = text
    }
    fragment.append(draft.output.slice(cursor, mark.start), highlight)
    cursor = mark.end
  }
  fragment.append(draft.output.slice(cursor))
  preview.replaceChildren(fragment)
}

function editReplacement(draft, offset, entry, trigger, redraw) {
  const dialog = document.createElement('dialog')
  dialog.className = 'review'
  dialog.setAttribute('aria-labelledby', 'edit-replacement-title')
  dialog.innerHTML = `
    <form>
      <h2 id="edit-replacement-title">Edit replacement</h2>
      <p class="review-original"></p>
      <label for="replacement-type">Category</label>
      <span class="select-control"><select id="replacement-type" name="category"></select></span>
      <label for="replacement-label">Custom label <small>(optional)</small></label>
      <input id="replacement-label" name="label" maxlength="40" autocomplete="off" spellcheck="false" aria-describedby="replacement-label-help">
      <p id="replacement-label-help">The label goes to the AI. Leave it blank to use the category and a letter.</p>
      <label class="review-keep"><input type="checkbox" name="visible"> Keep this text visible in this session</label>
      <p class="review-error" role="alert"></p>
      <div class="review-actions">
        <button type="button">Cancel</button>
        <button type="submit" class="primary">Save change</button>
      </div>
    </form>`
  const form = dialog.querySelector('form')
  const {category, label, visible} = form.elements
  dialog.querySelector('.review-original').textContent = entry.value
  for (const kind of new Set([...editableCategories, entry.kind])) {
    category.add(new Option(categoryLabels[kind], kind))
  }
  category.value = entry.kind
  label.value = entry.alias?.slice(1, -1) ?? ''
  visible.checked = entry.visible
  const updateFields = () => { category.disabled = label.disabled = visible.checked }
  visible.addEventListener('change', updateFields)
  updateFields()
  dialog.querySelector('button[type=button]').addEventListener('click', () => dialog.close())
  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (!trigger.isConnected) {
      dialog.close()
      return
    }
    const error = draft.edit(offset, {kind:category.value, label:label.value, visible:visible.checked})
    if (error) {
      dialog.querySelector('.review-error').textContent = error
      label.focus()
      return
    }
    const preview = trigger.closest('#preview')
    dialog.close()
    await redraw()
    preview.focus()
  })
  dialog.addEventListener('close', () => dialog.remove(), {once:true})
  document.body.append(dialog)
  dialog.showModal()
}
