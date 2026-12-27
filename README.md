<img src="extension/veil.svg" width="72" alt="Veil logo">

# Veil

A Chrome side panel for masking private details before sharing text with ChatGPT.
Version 0.1.0 is an experimental draft. No build, account with Veil, or API key required.

## Try it

1. Clone this repository or download and extract the source ZIP.
2. Enable Developer mode at `chrome://extensions`. Click **Load unpacked** and select
   the **extension** folder. Pin Veil. Reload any open ChatGPT tabs.
3. Click Veil. Add **Ada** to Private terms and type **Send Ada a quote for $500**
   in the panel. Names and companies require explicit terms, one per line.
4. Review the preview. Click **Insert preview** on an empty ChatGPT tab.
   Verify the draft on the site before pressing Send yourself.
5. Once the answer finishes, click **Read latest reply** in Veil.
   Original values appear only in the panel. Clear your session before changing chats.

To try it offline, click **Copy preview** and paste it into **AI reply**.
This also works as a fallback when the website changes.

<img src="docs/panel.png" width="340" alt="Veil replacing Ada and a budget with two aliases">

## Privacy and limitations

- Use fictional data for evaluation. Detection can miss sensitive details.
  Review every preview. Context, account information and anything typed directly
  into the site remain visible to the provider. Attachments are outside Veil.
- Common structured values get session aliases. Some credentials are redacted.
  Masking numbers can change calculations. Keep secrets out of prompts.
- The panel holds mappings in memory across tabs until cleared or unloaded.
  Clipboard history may retain previews. There is no encrypted vault or automatic
  per-chat isolation. Replies must preserve aliases for restoration.
- Tested in Chromium against a simulated chat page. Live ChatGPT compatibility
  has not been verified. The extension never clicks Send.

## Developer guide

[Installation](docs/install.md) · [ChatGPT adapter](docs/chatgpt.md) ·
[Detection](docs/detection.md) · [Session lifecycle](docs/session.md) ·
[Tests](docs/testing.md) · [Logo and icons](docs/brand.md)

Run `node --test` for the core suite. Keep changes small and independently
reviewable. Update docs and tests with behavior changes. Never commit real
prompts, keys or browser profiles.

Future work includes local name recognition, an optional encrypted vault
and additional providers.

## License

Veil is licensed under the [Apache License, Version 2.0](LICENSE).

Bundled [language processing code](docs/nlp.md) retains its MIT notices.
