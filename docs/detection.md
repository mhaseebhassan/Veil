# Detection

Run `node --test tests/detect.test.mjs` with Node 22 or newer.
Rules look for common email, phone, IPv4, HTTP(S) URL and currency formats.
Names and companies need one literal per line. Matches ignore case and may
include substrings. Overlaps merge. Recognized secret assignments consume
the rest of that line to handle spaces. Some bearer tokens, JWTs and key
prefixes are recognized. These heuristics can miss credentials or overmatch.
Keep credentials out of prompts entirely.
Additional patterns cover common quoted credential fields, credential-bearing connection URLs and PEM private key blocks. Incomplete key blocks consume the rest of the prompt.
When a name appears immediately after a strong employer cue such as work at, the resolver favors Company. Some workplaces can be locations. Change individual labels in the preview.
