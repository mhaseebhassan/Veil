# Local language processing

Veil bundles the ESM distribution of compromise 14.22.0. No remote model
or inference service is used. English entity tagging uses rules and a lexicon.
It can miss names and can mistake ordinary words for names.

To reproduce the vendor directory, use npm pack with --ignore-scripts for
compromise@14.22.0, efrt@2.9.1 and suffix-thumb@6.1.0. Extract the first
package's builds/three/compromise-three.mjs as compromise.mjs, and include
each package's LICENSE with its name. These MIT notices apply to the bundled
library and dependencies. Keep them in distributed copies.
Balanced and Strict also use the [local transformer](model.md). The rules remain available alongside neural predictions.
