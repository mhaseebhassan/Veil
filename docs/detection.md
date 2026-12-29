# Detection

Run `npm test` with Node 22 or newer. The regression examples track missed
details, false alarms and wrong categories. `node tests/model.mjs` runs the
same examples through the model after the website build.
Rules look for common email, phone, IPv4, HTTP(S) URL and currency formats.
Enter private terms one per line. Matches ignore case and may
include substrings. Overlaps merge. Recognized secret assignments consume
the rest of that line to handle spaces. Some bearer tokens, JWTs and key
prefixes are recognized. These heuristics can miss credentials or overmatch.
Keep credentials out of prompts entirely.
Additional patterns cover common quoted credential fields, credential-bearing connection URLs and PEM private key blocks. Incomplete key blocks consume the rest of the prompt.
Balanced uses the local model and rules for names and organizations. A phrase
like “work at leetcode” helps identify a lowercase employer, while ordinary
expressions like “work at home” are excluded from that rule. Workplaces can
also be locations. Change individual labels in the preview.
