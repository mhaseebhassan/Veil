# Verification

Run `node --test` from the repository root with Node 22+ for core tests.
For the optional browser check, use a development checkout and run:

```sh
npm install --no-save --package-lock=false playwright-core@1.61.1
npx playwright-core install chromium
node tests/browser.mjs
```

The test loads the unpacked extension in a disposable Chromium profile.
It opens the panel document as a tab and routes the chat tab to a synthetic
HTML fixture. It checks masked insertion, draft preservation, reply restoration,
clearing aliases and horizontal overflow at 360 px. It does not exercise the
toolbar launch, OS clipboard, a signed-in account or the real ChatGPT editor.

For a manual check, follow [installation](install.md), then [ChatGPT](chatgpt.md)
using fictional data. Confirm a multiline draft, repeated names, a follow-up
and a fresh session. Review the preview and site draft before sending.
A clipboard stub checks that Copy preview transfers only masked text and that recognized passwords remain redacted.

Run `node tests/auto.mjs` for three simulated provider pages. The tests
exercise one-click submission, credential blocking, partial and complete
replies, first-turn path changes, isolation when navigating away and back,
and a missing Send button. No actual AI service receives a message.

## Local packaging

On Windows with bsdtar, run `node scripts/package.mjs` from a clean checkout.
It prints a staging path and creates a versioned ZIP under dist with the
Apache license and dependency notices. Set VEIL_EXTENSION to the staging
path or extracted ZIP directory to run both browser checks against that copy.
Run `node tests/layout.mjs` for responsive checks. Set VEIL_SHOTS to an output directory for light and dark screenshots. The fixture routes Gemini to a local page.
