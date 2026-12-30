# Detection

Run `npm test` with Node 22 or newer. The regression examples track missed
details, false alarms and wrong categories. `node tests/model.mjs` runs the
same examples through the model after the website build.
Rules look for common email, phone, IPv4, HTTP(S) URL and currency formats.
They also recognize bracketed email markers such as `[at]`, some spelled
email formats, and CNICs with 5-7-1 digit grouping. Compact CNIC numbers use an
identity label as context. Recognized CNICs receive a distinct reversible alias.
All levels mask standalone digits, including ordinary counts, decimals and
salary shorthand such as 50k, 2.5 lakh and 150,000 PKR. Check calculations
before sharing since aliases hide the values. Numbers written as words and
digits embedded in arbitrary words may still pass through. Balanced and Strict
use residence cues like “I live in” to correct ambiguous company predictions.
Punctuation after a link or amount remains in the sentence. Paired parentheses
inside the link stay with the URL.

Enter private terms one per line. Matches ignore case and may
include substrings. Names remembered from earlier prompts match at word
boundaries so that a name like “Ali” does not hide part of “alias”.
Overlaps merge. Recognized secret assignments consume
the rest of that line to handle spaces. Some bearer tokens, JWTs and key
prefixes are recognized. These heuristics can miss credentials or overmatch.
Keep credentials out of prompts entirely.
Additional patterns cover common quoted credential fields, credential-bearing connection URLs and PEM private key blocks. Incomplete key blocks consume the rest of the prompt.
Credential rules also recognize prefixed assignment names such as
`DB_PASSWORD`, values following `password is`, and Google-style key
prefixes. Recognized credentials are never restored.

Balanced and Strict can use phrases such as `mera naam … hai` and
numbered street patterns to refine name and address boundaries. Strict
adds place, numeric date and ID rules. Capitalization alone does not
trigger masking.

Balanced uses the local model and rules for names and organizations. It also
uses introductions and direct questions to catch lowercase names. A phrase
like “work at leetcode” helps identify a lowercase employer, while ordinary
expressions like “work at home” are excluded from that rule. Workplaces can
also be locations. Change individual labels in the preview.
