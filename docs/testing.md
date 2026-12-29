# Verification

From the repository root with Node 22 or newer:

```sh
npm ci
npx playwright-core install chromium
npm test
npm run build:site
npm run test:browser
```

The detection examples cover casual lowercase prompts, company-name boundaries,
ordinary workplace expressions, contact details and credentials. The browser
suite runs those examples through the bundled model as well as the rules. It
reports missed spans, false alarms and wrong categories separately. This small
regression set measures the examples in [detection.json](../tests/fixtures/detection.json).
See [model results](model.md) for the larger evaluation.

Browser checks use disposable Chromium profiles and saved mock editors.
They cover the website, extension panel, in-page masking, three-provider
confirmation and send, credential blocking, draft isolation, restoration,
website handoff and layout. Mock editors never contact the providers.

## Test the live editors

Run `npm run test:live` before a release. The check tries to insert and clear a
fictional preview in a fresh Chromium profile. Providers that require sign-in or
block the browser are reported as unavailable.

For an unavailable provider, load the built extension into a signed-in Chrome
profile as described in [installation](install.md). In a new chat, use a fictional
prompt with a name and a company. Confirm that Manual inserts only the preview
and leaves the provider's Send button available. Then verify that Auto prompts
for confirmation, the reply restores the original details, and the editor can
still accept another draft. Repeat for ChatGPT, Gemini and Claude.

## Packaging and CI

Run `npm run package` to build a versioned ZIP and print the unpacked staging path.
Use Windows bsdtar or install `zip` on Linux or macOS. Set `VEIL_EXTENSION` to
the staging path or extracted ZIP directory to run the browser checks against
the package.

[Verify Veil](../.github/workflows/verify.yml) runs on every push and pull request.
It builds the site and extension, runs the browser checks against the staged
extension, and uploads the ZIP when the checks pass. Run the live check separately.
