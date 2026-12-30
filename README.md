<img src="extension/veil.svg" width="72" alt="Veil logo">

# Veil

**0.8.1 · [Open the website](https://veil-by-haseeb.vercel.app/) · [Download Chrome extension](https://veil-by-haseeb.vercel.app/Veil.zip) · [Apache 2.0](LICENSE)**

Open **Review** beside the AI composer to select the details Veil should
mask. **Mask selected** updates the draft and **Undo masking** brings it back.
When the reply echoes an alias, Veil shows the restored text in the chat, with
a toggle to see the masked original.

Use **Get extension** on the website for installation steps. In the web editor, hover over a replacement to locate the original. Use **Focus mode** for long drafts and Escape to return. Ctrl or Cmd + Enter scans immediately. Use **Paste reply** to read the clipboard on demand and restore the details from this session.

Compose a prompt in a local side panel, review what leaves your device,
and restore aliases in replies from ChatGPT, Google Gemini or Claude.
No Veil account or API key. A quantized BERT model runs on your device.
The extension bundles it. The website loads the files from Veil on the first model scan.

## Choose where to write

- [Website](https://veil-by-haseeb.vercel.app/) — automatic or manual scanning, editable replacements, preview and restored replies.
- [Extension panel](docs/workflows.md) — compose outside the AI website and transfer the preview.
- [Native chat editor](docs/native.md) — use Mask beside the V or opt in to Auto for plain Enter and recognized Send clicks. The site can see the original as you type.
- [Website handoff](docs/handoff.md) — with the extension installed, Open draft inserts the preview into a new provider tab. Review and send there.

<img src="docs/panel.png" width="320" alt="Auto mode with Gemini and highlighted replacements"> <img src="docs/dark.png" width="267" alt="Veil in a narrow dark panel">

## Try it

1. Clone the repo or [download and extract the source ZIP](https://github.com/mhaseebhassan/Veil/archive/refs/heads/main.zip). Open `chrome://extensions`,
   enable Developer mode and load the **extension** directory unpacked.
2. Pin Veil, reload your AI tabs and click the V icon. Check the provider badge.
3. In Veil, try “Write a proposal for Muhammad Haseeb at VentureFit for $500.”
   Check each replacement. Click it to change the category, set a label, or keep it visible. Select any missed phrase and click **Mask selection**.
4. Choose a workflow. Use fictional data while testing this release.

| Workflow | What happens |
| --- | --- |
| Manual (default) | Insert preview puts the masked text in the site editor. Send there, then click Read latest. |
| Auto | Veil opens a confirmation when it detects details. **Skip confirmation in Auto** enables one-click sending. The panel reads and restores reply snapshots for up to three minutes. Verify delivery on the site. |
| Clipboard fallback | Copy remembers aliases. Paste a response under View or paste masked reply. |

## Appearance

Veil follows your device theme until you click the sun or moon in the header. The site and extension remember the choice on this device.

## Protection levels

| Level | What Veil looks for |
| --- | --- |
| Basic | Private terms, common credentials, emails, phones, CNICs, IPv4 addresses, URLs, salaries and standalone numbers |
| Balanced (default) | Basic plus local BERT and rules for names, companies, addresses and residence cues, including some Roman Urdu name cues |
| Strict | Balanced plus extra place, date and ID rules |

Recognized credentials are redacted. Auto and Strict block transfer until
they are removed. Masking numbers can affect calculations. Check the preview.
Choose a level for each provider. The website and extension remember their own preferences on this device.

## Privacy limits

- The AI site sees its own native drafts immediately. It also sees inserted
  previews immediately. Context, missed details, attachments, other tools
  and account metadata can expose information. Avoid sensitive test data.
- Restored text stays in the panel or web workspace. Chat documents and paths get separate
  in-memory sessions, with a heuristic for new-chat URL changes. Closing or
  reloading can lose mappings. **Clear all** forgets panel sessions. It
  cannot clear the OS clipboard or content already shared with a site.
- Automatic reading polls the active supported page. Click Stop reading
  to end it. Responses that rewrite aliases may not restore correctly.
- Tested against simulated provider pages in Chromium. See the testing guide for live editor checks. If selectors break, inspect
  any pending draft before retrying and use the clipboard fallback.

## Developer guide

[Model results](docs/model.md) · [Training](training/README.md) · [Privacy](https://veil-by-haseeb.vercel.app/privacy.html) · [Panel design](docs/interface.md) · [Install](docs/install.md) · [Workflows](docs/workflows.md) ·
[Provider adapters](docs/chatgpt.md) · [Privacy levels](docs/privacy.md) ·
[Detection](docs/detection.md) · [Sessions](docs/session.md) ·
[Testing and packaging](docs/testing.md) · [Brand](docs/brand.md)

Run `npm test` with Node 22+ for core tests. GitHub Actions runs these tests,
checks the bundled model and browser workflows, and publishes the extension ZIP as a build artifact.
The browser tests use disposable profiles and simulated sites.

### Detection accuracy baseline

Run `npx playwright-core install chromium` once and `npm run test:accuracy`
to evaluate the shipped detector on 1,200 synthetic prompts from 300 templates.
The baseline includes Pakistani names, Roman Urdu, phone formats, PKR amounts,
CNICs and prompts with no private values. It runs Basic, Balanced and Strict
locally using the bundled model where applicable.

See [ACCURACY.md](ACCURACY.md) for before-and-after scores, including Balanced
full-value recall, false positives, per-type precision and recall, restoration
results, and the full list of misses. These figures describe a reused synthetic
test set with some shared sentence patterns. Check every preview before sending.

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



