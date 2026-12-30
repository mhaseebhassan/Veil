# Veil detection evaluation

This evaluation uses **synthetic data only**. It covers 1,200 distinct prompts
from 300 templates, with 1,188 labeled occurrences and 80 clean controls.
There are four variants per template. The corpus includes 270 templates
combining type-specific sentences with three contexts, 20 clean templates
and 10 mixed-detail templates. Cases include Roman Urdu, Pakistani
names and phone formats, lowercase and misspelled names, common-word names,
PKR shorthand, CNIC formats, and prompts with mixed private details. The
contacts, credentials and addresses are fictional test data.

## Before and after

Both runs use the same prompts and labels. The current run measures changes
informed by the baseline misses. This is a regression comparison on a reused
synthetic corpus, with no independent estimate of real-world performance.

| Mode | Exact recall | Exact precision | Full masking recall | Clean prompts masked (of 80) | Replies restored after |
| --- | ---: | ---: | ---: | ---: | ---: |
| Basic | 48.3% → 56.5% | 52.8% → 62.8% | 55.8% → 59.0% | 0 → 0 | 864/864 |
| Balanced | 66.1% → 76.4% | 51.0% → 61.4% | 80.6% → 83.8% | 16 → 16 | 1098/1098 |
| Strict | 76.6% → 87.0% | 28.3% → 74.7% | 90.0% → 93.2% | 80 → 16 | 1110/1110 |

Balanced, the default mode, fully masked **83.8%** of labeled values on
this set, up from 80.6%. Its exact person labels rose from 84 to 99 out
of 100, and exact address labels rose from 59 to 76 out of 80. All modes
now assign the dedicated CNIC label to 77 of 80 CNICs. A compact 13-digit
value without a recognizable CNIC cue can still receive another label.

Removing the capitalization rule cut Strict's clean-prompt masks from
80 to 16. Those 16 prompts still receive a mask in Balanced too.
Separate regressions cover conversational passwords, prefixed environment
assignments, Google-style keys, obfuscated emails, and the conjunction in
“Ask Bilal and Sana to send Hamza the report.”

## Current results by type

R is exact recall, P is exact precision, and M is full masking recall.
Each mode sees the same labeled occurrences. Generic name tags come from
Strict rules and are scored against the same gold categories as other tags.
n/a means the denominator was zero.

| Type | Labels | Basic R | Basic P | Basic M | Balanced R | Balanced P | Balanced M | Strict R | Strict P | Strict M |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Address | 80 | 0.0% | n/a | 0.0% | 95.0% | 60.3% | 100.0% | 95.0% | 63.3% | 100.0% |
| Amount | 84 | 91.7% | 100.0% | 100.0% | 76.2% | 98.5% | 100.0% | 76.2% | 98.5% | 100.0% |
| CNIC | 80 | 96.3% | 100.0% | 100.0% | 96.3% | 100.0% | 100.0% | 96.3% | 100.0% | 100.0% |
| Date | 76 | 0.0% | n/a | 0.0% | 0.0% | n/a | 1.3% | 72.4% | 98.2% | 75.0% |
| Email | 84 | 95.2% | 95.2% | 95.2% | 95.2% | 95.2% | 95.2% | 95.2% | 95.2% | 95.2% |
| ID | 76 | 0.0% | n/a | 25.0% | 0.0% | n/a | 25.0% | 69.7% | 54.6% | 75.0% |
| IP address | 76 | 75.0% | 100.0% | 75.0% | 75.0% | 100.0% | 75.0% | 75.0% | 100.0% | 75.0% |
| Standalone number | 72 | 100.0% | 15.6% | 100.0% | 90.3% | 18.1% | 100.0% | 90.3% | 63.1% | 100.0% |
| Company | 76 | 0.0% | n/a | 0.0% | 68.4% | 80.0% | 75.0% | 68.4% | 81.3% | 75.0% |
| Person | 100 | 0.0% | n/a | 1.0% | 99.0% | 32.8% | 100.0% | 99.0% | 33.1% | 100.0% |
| Phone | 84 | 100.0% | 96.6% | 100.0% | 100.0% | 96.6% | 100.0% | 100.0% | 96.6% | 100.0% |
| Place | 76 | 0.0% | n/a | 0.0% | 52.6% | 100.0% | 76.3% | 75.0% | 100.0% | 98.7% |
| Credential | 76 | 100.0% | 100.0% | 100.0% | 100.0% | 100.0% | 100.0% | 100.0% | 100.0% | 100.0% |
| Supplied private term | 72 | 100.0% | 100.0% | 100.0% | 88.9% | 98.5% | 100.0% | 88.9% | 98.5% | 100.0% |
| Link | 76 | 100.0% | 100.0% | 100.0% | 97.4% | 97.4% | 100.0% | 97.4% | 97.4% | 100.0% |
| Generic name tag | 0 | n/a | n/a | n/a | n/a | n/a | n/a | n/a | n/a | n/a |

## How to read the results

- **Exact recall** is the share of labels whose span and type both match.
  **Exact precision** is the share of predicted marks matching a label on
  both fields. A wider span or wrong type fails both exact checks.
- **Full masking recall** gives credit when all characters in a value are
  covered, including by multiple adjacent marks or a wider mark. A partly
  masked value is a miss. Consistent offsets refer to occurrences, so a
  value appearing twice must be protected twice.
- **Replies restored** counts prompts with at least one mask. The test sends
  a simulated reply that quotes the actual aliases in reverse order. It
  compares each replacement with the exact source substring and verifies
  that recognized credentials stay redacted. It exercises the session
  mapping with intact aliases. It does not measure detection, provider
  behavior, or replies that rewrite aliases.
- These rates depend on the corpus mix and its test formats. Every clean
  prompt includes a capitalized instruction, which affected the original
  Strict results. Term prompts supply
  their private term. Everything else starts with an empty session. Check
  the preview before sending.

## Reproduce and inspect

Run `npm ci`, `npx playwright-core install chromium` and
`npm run test:accuracy`. The benchmark loads the shipped extension modules
in local Chromium. It calls the production model client and session preview,
using Strict and Balanced with the same model predictions and Basic without
model predictions. The second run changes the detection rules. The bundled
model, restoration code and labeled evaluation corpus are unchanged.

- [Templates and fake values](accuracy/templates.json)
- [Prompts, exact labels and offsets](accuracy/prompts.jsonl)
- [Original baseline counts and rates](accuracy/baseline.json)
- [Current counts and rates](accuracy/results.json)
- [All exact misses, including partial masks and wrong types](accuracy/misses.jsonl)
- [All unmatched predictions](accuracy/false-positives.jsonl)
- [Restoration failures](accuracy/restore-failures.json)
