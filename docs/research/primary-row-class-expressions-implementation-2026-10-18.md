# Primary-row class expressions: implementation record

Date: 2026-10-18. Scope: local working tree after archive 1.144.2; no new tagged release or public repository update.

Implemented bounded AND/OR/NOT expression variants within the existing conditional class array, reusing the child expression normalizer, criteria, canonical traversal and editor. Uniform/conditional class limits apply across old and new rule forms. Legacy definitions retain their canonical JSON, report shapes and methods. Actual row types flow through literal domains, same/separate-dataset source/target checks, child link applicability and instance RDF generation.

Every numeric expression leaf is inspected independently of Boolean short circuits. Invalid nonempty cells block the new model and cannot become matches through negation; empty numbers are separately counted and retain explicit Boolean semantics. Previews and RDF evidence include raw per-node counts, per-condition counts and bounded original-row numeric findings. The UI explains the distinction between Boolean matches and valid class matches, restores saved expressions and invalidates confirmation after edits.

Portable UTF-8 JSON drafts carry one to eight legacy/expression rules and exact bindings for all referenced column names/positions. Parsing enforces strict fields, shared rule/class bounds, canonical expressions and a 1 MiB cap. The frontend checks declared classes against the selected ontology. Successful imports clear reviewer/rationale/preview/confirmation; unsuccessful imports retain previous inputs. File reads use synchronous submission guards, context/epoch/unmount checks and pending-input propagation to the surrounding workbench.

New methods: row model 7; ontology applicability 13; same-dataset relationships 12; cross-dataset relationships 10. RDF generator 33 independently enforces the new model and requires new current exports while preserving earlier receipts. Literal/reference policy details remain retained. The existing model mutation, snapshot, stale-review and publication-approval rules continue to apply.

Added a [manual synthetic CSV](../../examples/datasets/conditional-records-grouped.csv), a [portable rule draft](../../examples/ontologies/grouped-class-template.json), an [architecture/workflow guide](../architecture/primary-row-class-expressions.md), OpenAPI request schema variants and status/changelog updates. The intended manual fixture has four class matches and, after the documented literal/relationship reviews, eight subjects and twenty triples. Those counts are derived from the fixture definition and have **not** been established by executing a functional test.

Compilation completed successfully:

- `npm.cmd run api:openapi`: core and API TypeScript builds plus regeneration of `docs/api/openapi.json`.
- `npm.cmd run build -w @sodpub/frontend`: frontend TypeScript and Vite production build, 149 modules transformed.
- `npm.cmd run typecheck -w @sodpub/worker`: dependent worker TypeScript check.

No functional, regression, browser, Docker or live portal tests were added or run. Two existing generator-version expectations were aligned with version 33; their scenarios remain unexecuted. At the maintainer's request, runtime verification is deferred. Compilation does not establish numerical correctness, history compatibility or browser behavior; these require the later functional/regression pass.
