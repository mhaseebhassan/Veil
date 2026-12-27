# Website to extension

The optional site content script runs only on the project's Vercel
path. When enabled, Copy & open becomes Open draft. A trusted click reads
the outgoing preview and provider selection. The extension opens a fresh
tab at a fixed provider URL, waits for an empty editor, and requests one
insertion. It never submits or reads a response for the website. Check the
new tab before sending. Return to the original tab and paste the reply.
If a provider redirects to login or the editor cannot be recognized, use
Copy preview. No prompt goes into the URL or persistent extension storage.

Run node tests/handoff.mjs after building the site. It uses an intercepted fixture for the destination editor.
