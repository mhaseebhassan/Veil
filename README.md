<img src="extension/veil.svg" width="72" alt="Veil logo">

# Veil

**0.3.0 · Chrome extension · [Apache 2.0](LICENSE)**

Compose a prompt in a local side panel, review what leaves your device,
and restore aliases in replies from ChatGPT, Google Gemini or Claude.
No backend, model downloads, API keys or build step.

<img src="docs/panel.png" width="320" alt="Auto mode with Gemini and highlighted replacements"> <img src="docs/dark.png" width="267" alt="Veil in a narrow dark panel">

## Try it

1. Clone the repo or extract its source ZIP. Open `chrome://extensions`,
   enable Developer mode and load the **extension** directory unpacked.
2. Pin Veil, reload your AI tabs and click the V icon. Check the provider badge.
3. In Veil, try “Write a proposal for Muhammad Haseeb at VentureFit for $500.”
   Check every replacement. Select any missed phrase and click **Mask selection**.
4. Choose a workflow. Use fictional data while testing this release.

| Workflow | What happens |
| --- | --- |
| Manual (default) | Insert preview puts the masked text in the site editor. Send there, then click Read latest. |
| Auto | The Send to button names the active provider, inserts the preview and clicks Send once. The panel reads and restores reply snapshots for up to three minutes. Verify delivery on the site. |
| Clipboard fallback | Copy remembers aliases. Paste a response under View or paste masked reply. |

## Protection levels

| Level | What Veil looks for |
| --- | --- |
| Basic | Private terms, common credentials, emails, phones, IPv4 addresses, URLs and amounts |
| Balanced (default) | Basic plus offline English name and company recognition |
| Strict | Balanced plus locations, numeric dates, IDs and capitalized words. More false positives are likely. |

Recognized credentials are redacted. Auto and Strict block transfer until
they are removed. Masking numbers can affect calculations. Check the preview.

## Privacy limits

- Only text typed in Veil goes through its scanner. The site sees inserted
  previews immediately. Context, missed details, attachments, other tools
  and account metadata can expose information. Avoid sensitive test data.
- Restored text stays in the panel. Chat documents and paths get separate
  in-memory sessions, with a heuristic for new-chat URL changes. Closing or
  reloading can lose mappings. **Clear all** forgets panel sessions. It
  cannot clear the OS clipboard or content already shared with a site.
- Automatic reading polls the active supported page. Click Stop reading
  to end it. Responses that rewrite aliases may not restore correctly.
- Tested against simulated provider pages in Chromium. Signed-in production
  editors and toolbar launch remain unverified. If selectors break, inspect
  any pending draft before retrying and use the clipboard fallback.

## Developer guide

[Panel design](docs/interface.md) · [Install](docs/install.md) · [Workflows](docs/workflows.md) ·
[Provider adapters](docs/chatgpt.md) · [Privacy levels](docs/privacy.md) ·
[Detection](docs/detection.md) · [Sessions](docs/session.md) ·
[Testing and packaging](docs/testing.md) · [Brand](docs/brand.md)

Run `node --test` with Node 22+ for core tests. The optional browser tests
use disposable profiles and simulated sites. Keep changes small, update
tests and docs with behavior changes, and never commit personal prompts.

## Suggested next features

1. **Provider health checks** showing exactly which editor, reply or Send
   capability is unavailable before a transfer.
2. **Local multilingual detection** with an evaluation set for Urdu,
   Roman Urdu and English, including missed names and false positives.
3. **Project dictionaries** with optional encrypted persistence, automatic
   locking and an explicit delete action. Keep session-only use available.
4. **Calculation mode** to selectively retain non-sensitive numbers after
   warning that amount masking can change results.

## License

Veil is licensed under the [Apache License, Version 2.0](LICENSE).
The [bundled language library and its dependencies](docs/nlp.md)
retain their MIT license notices in [extension/vendor](extension/vendor).

