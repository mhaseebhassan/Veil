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
