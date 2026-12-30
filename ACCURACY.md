# Veil detection baseline

This evaluation uses **synthetic data only**. It covers 1,200 distinct prompts
from 300 templates, with 1,188 labeled occurrences and 80 clean controls.
There are four variants per template. The corpus includes 270 templates
combining type-specific sentences with three contexts, 20 clean templates
and 10 mixed-detail templates. Cases include Roman Urdu, Pakistani
names and phone formats, lowercase and misspelled names, common-word names,
PKR shorthand, CNIC formats, and prompts with mixed private details. The
contacts, credentials and addresses are fictional test data.

| Mode | Exact recall | Exact precision | Full masking recall | Clean prompts masked | Replies restored |
| --- | ---: | ---: | ---: | ---: | ---: |
| basic | 48.3% | 52.8% | 55.8% | 0/80 | 846/846 |
| balanced | 66.1% | 51.0% | 80.6% | 16/80 | 1098/1098 |
| strict | 76.6% | 28.3% | 90.0% | 80/80 | 1199/1199 |

Balanced fully masked 957 of 1,188 values. Strict covered 112 more values
and masked something in all 80 clean controls. Balanced fully masked all
100 people in this set, with 84 exact person labels. It fully masked 76
of 80 addresses and 62 of 80 CNICs. Veil has no dedicated CNIC category.
Some CNICs were masked under other labels, and others were only partly masked.

## Results by type

R is exact recall, P is exact precision, and M is full masking recall.
Each mode sees the same labeled occurrences. Generic name tags come from
Strict rules and are scored against the same gold categories as other tags.
n/a means the denominator was zero.

| Type | Labels | Basic R | Basic P | Basic M | Balanced R | Balanced P | Balanced M | Strict R | Strict P | Strict M |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Address | 80 | 0.0% | n/a | 0.0% | 73.8% | 45.0% | 95.0% | 73.8% | 47.2% | 95.0% |
| Amount | 84 | 88.1% | 100.0% | 100.0% | 79.8% | 98.5% | 100.0% | 79.8% | 98.5% | 100.0% |
| CNIC | 80 | 0.0% | n/a | 75.0% | 0.0% | n/a | 77.5% | 0.0% | n/a | 77.5% |
| Date | 76 | 0.0% | n/a | 0.0% | 0.0% | n/a | 1.3% | 72.4% | 98.2% | 75.0% |
| Email | 84 | 75.0% | 100.0% | 75.0% | 75.0% | 100.0% | 75.0% | 75.0% | 100.0% | 75.0% |
| ID | 76 | 0.0% | n/a | 25.0% | 0.0% | n/a | 25.0% | 69.7% | 54.6% | 75.0% |
| IP address | 76 | 75.0% | 100.0% | 75.0% | 75.0% | 100.0% | 75.0% | 75.0% | 100.0% | 75.0% |
| Standalone number | 72 | 100.0% | 13.7% | 100.0% | 90.3% | 15.9% | 100.0% | 90.3% | 42.2% | 100.0% |
| Company | 76 | 0.0% | n/a | 0.0% | 68.4% | 80.0% | 75.0% | 68.4% | 81.3% | 75.0% |
| Person | 100 | 0.0% | n/a | 0.0% | 84.0% | 24.3% | 100.0% | 84.0% | 24.6% | 100.0% |
| Phone | 84 | 100.0% | 58.3% | 100.0% | 100.0% | 62.7% | 100.0% | 100.0% | 62.7% | 100.0% |
| Place | 76 | 0.0% | n/a | 0.0% | 52.6% | 100.0% | 76.3% | 75.0% | 100.0% | 100.0% |
| Credential | 76 | 100.0% | 100.0% | 100.0% | 100.0% | 88.4% | 100.0% | 100.0% | 88.4% | 100.0% |
| Supplied private term | 72 | 100.0% | 100.0% | 100.0% | 88.9% | 98.5% | 100.0% | 88.9% | 98.5% | 100.0% |
| Link | 76 | 100.0% | 100.0% | 100.0% | 97.4% | 97.4% | 100.0% | 97.4% | 97.4% | 100.0% |
| Generic name tag | 0 | n/a | n/a | n/a | n/a | n/a | n/a | n/a | 0.0% | n/a |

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
  prompt includes a capitalized instruction and Strict can mask ordinary
  capitalized words. Term prompts supply
  their private term. Everything else starts with an empty session. Check
  the preview before sending.

## Reproduce and inspect

Run `npm ci`, `npx playwright-core install chromium` and
`npm run test:accuracy`. The benchmark loads the shipped extension modules
in local Chromium. It calls the production model client and session preview,
using Strict and Balanced with the same model predictions and Basic without
model predictions. Detection, model and restoration code were unchanged.

- [Templates and fake values](accuracy/templates.json)
- [Prompts, exact labels and offsets](accuracy/prompts.jsonl)
- [Raw counts and rates](accuracy/results.json)
- [All exact misses, including partial masks and wrong types](accuracy/misses.jsonl)
- [All unmatched predictions](accuracy/false-positives.jsonl)
- [Restoration failures](accuracy/restore-failures.json)
