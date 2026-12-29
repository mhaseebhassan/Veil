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

The web and panel composers reserve bracketed labels already present in a shared
prompt. Entering an earlier alias as literal text in a later prompt gives it a
fresh private-term label. This preserves the literal text when the reply is
restored. In a provider editor, scanning an already masked draft preserves its
existing aliases and masks any new details.

Choosing **Mask selection** again revokes visibility for matching values,
including a kept name containing the selected phrase. Each preview mark carries
source and output offsets for the same match. Both ranges use JavaScript string
indices and exclude the end position. Only editable marks provide access to
the original value.
