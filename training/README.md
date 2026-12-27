# Local training data

Source: [nbroad, pii-dd-mistral-generated v1](https://www.kaggle.com/datasets/nbroad/pii-dd-mistral-generated/versions/1)
on Kaggle, Apache 2.0. Derived examples are excerpts and new prompts, with
renamed labels and recomputed UTF-16 offsets. Do not use real user prompts.
Raw text and generated splits stay in ignored dist/. Node 22+ is sufficient.

From the repository root in PowerShell:

```powershell
New-Item -ItemType Directory -Force dist
curl.exe -fL https://www.kaggle.com/api/v1/datasets/download/nbroad/pii-dd-mistral-generated -o dist/nbroad.zip
tar -xf dist/nbroad.zip -C dist mixtral-8x7b-v1.json
node training/prepare.mjs
```

The preparer pins the JSON digest, checks reconstructed text, groups by the
first normalized student name and takes excerpts from the opening, middle and
end. Only training gets templated chat examples. Exact repeated excerpts are
removed. Secondary identities or similar templates can recur across groups.
The source labels student names and mailing addresses, not every public name
or company. This benchmark does not represent real customer traffic.

Run `node training/train.mjs` to fit a three-way softmax classifier with
AdaGrad on the local CPU. Six seeded passes over the training tokens use
shape, context, line position and a fixed cue list. Features seen fewer
than five times are dropped. Integer weights in hundredths are written
to dist/weights.mjs. No external ML runtime or user data is required.

The baseline is a research comparison only. Run node training/baseline/evaluate.mjs
after training it. The extension does not ship its features or weights.
The training split now includes short street forms, additional context patterns
and unlabeled everyday prompts. Dev and test keep source excerpts only.
