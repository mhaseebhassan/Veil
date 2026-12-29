# Two workflows

Manual is the default. Insert the preview, verify it on the site and send
there. Read latest imports one snapshot. Copy and paste remain available.

Auto is opt-in. When the scan finds details, **Review for** opens a confirmation
with the exact text and provider. Choose **Back to editing** to change a replacement.
**Send to** inserts the preview and clicks the provider's Send control once. For drafts with no
findings, **Send to** is available directly. Enable **Skip confirmation in Auto** to use it for
every eligible draft. It clears the prompt after the click. Confirm delivery on the site.
The panel polls the active provider every half second and reads reply snapshots
for up to three minutes after a send. Stop reading, switch modes or
change chats to end the watch. Read latest handles slow replies.
No automatic retries. Recognized credentials block both actions in Auto.

A panel keeps up to ten previous in-memory sessions keyed by document and path.
Changing to another supported chat swaps drafts, dictionary, reply and aliases.
Unsupported tabs leave the last draft available for manual copy. Workflow mode applies to the panel.
The protection level is saved per provider. Changing providers loads that provider's saved level.
Clear all resets panel sessions.
A fresh conversation can retain its session if the same document changes
to a new chat path within two minutes and still displays the inserted preview.
Reloads, redirects, URL variants and provider formatting can break continuity.
This is a convenience heuristic. Clear all between sensitive projects.
Extension storage holds the protection and confirmation preferences. Draft text, private terms,
replacement edits and alias mappings stay in memory.

