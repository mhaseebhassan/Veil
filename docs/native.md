# In-page controls

On ChatGPT, Claude and Gemini, Veil looks for one visible supported text
editor. Click Veil · Mask to replace the draft in place and check it before
sending. Choose Basic, Balanced or Strict independently of the panel.

Auto starts off. When enabled it intercepts plain Enter and clicks on the
recognized Send button, scans the current text, checks the route and draft,
and clicks Send once if the text matches. Shift+Enter remains a newline.
Shortcuts, uploads, custom editors, page scripts and changed selectors can
bypass this. It is not a network filter. If the control is missing use the
extension panel. Hiding the control requires turning Auto off first.

**The site already sees what you type in its editor.** For confidential
drafts use the extension-owned panel from the start. Never paste credentials.
Veil can leave a masked draft if submission fails. Verify delivery before retrying.

Use Read latest in the side panel to restore the in-page aliases. The local
offscreen document runs the worker and keeps up to 20 in-memory inline
sessions for 30 minutes after masking. Reloads or changed URLs can lose
the mapping. Clear all in the panel also requests deletion of inline sessions
across tabs. The provider and clipboard are unchanged.

Run `node tests/native.mjs` for a synthetic editor check covering manual
masking, restoration, automatic Enter, credential blocking and draft edits.
