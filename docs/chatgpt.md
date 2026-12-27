# ChatGPT integration

Reload existing chatgpt.com tabs after installing. The content script runs
only on that origin. It waits for a click in Veil and has no submit action.

- Insert preview targets the active tab in this window. It requires a visible
  empty editable #prompt-textarea. Verify the draft and send on the site.
- Read latest reply imports the last visible assistant message as plain text.
  Click again after streaming finishes. Verify you have the right chat.
- If the editor or reply markup changes, use Copy preview and paste replies manually.

No background recording or conversation tracking. A session is shared across
tabs in the same panel. Clear it when changing conversations. The site can
read the preview immediately on insertion, even before you press Send.
