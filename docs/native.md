# In-page controls

On ChatGPT, Claude and Gemini, Veil looks for one visible text editor. Choose
**Mask** beside the V to review the replacements in the draft before sending.
You can edit the masked draft and choose **Mask** again. The level menu shows
what each option covers. Changing it also updates that provider's default in
the extension panel.

Open **Review** beside the composer for individual findings. Veil scans after
a short pause while Review is open. Uncheck details you want to keep, then
choose **Mask selected** to update the draft. **Undo masking** restores the
previous draft until you edit it or leave the chat. An unchanged selection
can also be sent with Auto within the normal two-minute review window.

Auto starts off. When enabled it intercepts plain Enter and clicks on the
recognized Send button. Use **Mask** first if you want to review the text.
Veil reuses an unchanged preview for up to two minutes. Otherwise it scans
the current draft and clicks Send once if the text and chat still match.
An edit, navigation or switch to another tab cancels a pending send.
Shift+Enter remains a newline.
Shortcuts, uploads, custom editors, page scripts and changed selectors can
bypass this. It is not a network filter. If the control is missing use the
extension panel. To minimize the toolbar, turn Auto off and choose the minus
button. Select the V to expand it again.

**The site already sees what you type in its editor.** For confidential
drafts use the extension-owned panel from the start. Never paste credentials.
Veil can leave a masked draft if submission fails. Verify delivery before retrying.

When the latest reply contains a known alias, Veil displays the restored
plain text in the chat. **Show masked** reveals the provider's original
formatting and placeholders. The originals are rendered in an extension
frame. The provider's built-in copy button still copies its masked answer.
Use **Copy** in the restored view to get the restored text. When Veil cannot
isolate the reply body, it places the restored text directly below the reply.
If the frame is unavailable, choose **Read latest reply** in the side panel. The local
offscreen document runs the worker and keeps up to 20 in-memory inline
sessions for 30 minutes after masking. Reloads or changed URLs can lose
the mapping. Veil carries it into a new conversation when the first sent
message appears, even if the URL changes first. Clear all in the panel also
requests deletion of inline sessions across tabs. The provider and clipboard
are unchanged.

Run `node tests/native.mjs` with the saved provider fixtures to check manual
masking, repeated masks after edits, restoration, automatic Enter, credential
blocking, navigation, and the narrow toolbar layout.

The nearby review and undo workflow was informed by the
[Rescriber research project](https://github.com/PEACH-Research-Lab/Rescriber).
Veil implements it using its own model, controls and in-memory chat sessions.
