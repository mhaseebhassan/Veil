# Veil BERT

The encoder, vocabulary and original classification head come from
[Gravitee BERT Small PII](https://huggingface.co/gravitee-io/bert-small-pii-detection/tree/f8c27a85c51c0168f07b9dcf00265bf0a4097939)
under Apache 2.0. Veil modifies the quantized graph with a second trained head.
Training data comes from [nbroad on Kaggle](https://www.kaggle.com/datasets/nbroad/pii-dd-mistral-generated).
No real chat data or user corrections are collected.

The packaged WebAssembly runtime uses the three ort files from the dist folder
of npm onnxruntime-web 1.22.0. The MIT license and third-party notices are from
[microsoft/onnxruntime v1.22.0](https://github.com/microsoft/onnxruntime/tree/v1.22.0).
The package uses one local WASM thread. No CDN or remote model service.

## Held-out check

Run `node training/score.mjs test` after the [browser setup](testing.md).
On 720 held-out synthetic windows the Balanced detector produced the following
results. Covered means one output span fully contains a gold span, even if
its category or boundaries differ. Exact requires both correct category
and boundaries. Returned counts include predictions absent from the labels.

| Target | Gold | Rules covered | Hybrid covered | Hybrid exact | Hybrid returned |
| --- | ---: | ---: | ---: | ---: | ---: |
| Student names | 490 | 183 | 484 | 400 | 564 |
| Street addresses | 170 | 0 | 167 | 150 | 172 |

This synthetic benchmark measures a narrow task. Six names
and three addresses lacked full coverage. The model can overmask, especially
with ambiguous titles and unfamiliar languages. The browser tokenizer uses
an approximate uncased WordPiece implementation. Input is windowed with
overlap and token hits expand to whole words. Development head token F1
was 0.975. This separate metric does not measure complete redactions.

Basic skips BERT. Balanced and Strict wait for the worker and refuse transfer
on scan errors. Local resources require self-only fetch and WASM compilation
in the extension CSP. No external inference or dynamic remote code.


The revised model also predicts organizations. On the separate 100-item
synthetic workplace challenge, 87 company mentions were fully covered and
77 had exact company boundaries and labels. There were 86 predicted company
spans. Run `node training/score.mjs workplace` to reproduce. The original
Kaggle windows have no company labels, so they cannot validate this class.
The Kaggle test has been reused for comparison across two releases.
