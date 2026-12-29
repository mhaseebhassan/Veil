# Session lifecycle

Create one session per panel. Preview changes are provisional. Call remember()
only on the current preview after a successful transfer. Exact values share
aliases, including across follow-ups. Different capitalization of an original
gets its own alias.

Restore each complete reply snapshot in one pass. Unknown or altered tokens
stay visible. Never treat restored output as trusted HTML. A reply can repeat
aliases deliberately. Clear the session before switching chats.
See [workflows](workflows.md) for the panel session cache and first-turn transition.
Aliases combine a category and a letter, such as `[Person A]` or `[Company A]`.
Native editor aliases begin with `[Chat …]` so the panel can restore replies from
both workflows. Editing a category or creating a custom label preserves any previously
shared aliases. Keeping a detail visible applies to matching values in this session.
Labels may repeat across sessions. Restore replies in the session that shared the prompt.
