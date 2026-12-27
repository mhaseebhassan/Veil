# Veil

A Chrome side panel for reviewing text before sharing it with ChatGPT.
The first draft targets a small round trip with no backend.

1. Compose in Veil and add private names or project terms.
2. Inspect the exact masked text before transferring it.
3. Send manually in ChatGPT. Read restored replies in Veil.

## Design decisions

- Keep originals and aliases in panel memory. Start a fresh session per conversation.
- Redact recognized secrets irreversibly. Keep other aliases consistent within a session.
- Only pass reviewed text to the page. Never render restored text there.
- Support manual copy and paste if the site changes.

Detection can miss sensitive content. Context, account metadata and text typed
directly into the site remain visible to the provider. Use fictional data for tests.

## Development

Keep changes small and independently reviewable. Update docs and tests with
behavior changes. Never commit real prompts, keys, or browser profiles.

Future work includes local named entity recognition, an optional encrypted
vault, and additional providers. License selection is pending.
