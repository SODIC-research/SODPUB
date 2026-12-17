# Joint primary-source coverage: implementation record

Date: 2026-10-18. Scope: local working tree after source archive 1.144.2; no release or public repository publication.

Added an explicitly selected export requirement that every primary row subject have at least one outgoing object-property link across all active mappings. The shared graph inspection observes the complete ordered primary source list, deduplicates subject identities, retains full covered/uncovered counts and bounds missing-link findings to twenty original data rows. Hierarchy and additional primary-child links contribute; literals, `rdf:type`, incoming-only links and absent/omitted references do not. Children and separate local targets have no new outgoing-link obligation. No source identity is inferred from edge endpoints.

Added `requireOutgoingReferences` to canonical export policies, strict literal true/false preview query parsing, the export body schema and generated API documentation. False is omitted; existing canonical policy field order is retained before appending the new flag. Selected coverage requires valid nonempty source evidence, combines with all existing policies and is independently enforced by core generation, API export and current download. No model/data/publication mutation or persistent default is introduced.

German/English controls explain alternative optional relationship columns and exact obligation scope. Preview statistics and original-row findings are visible even without selecting the rule. Selecting/changing it clears preview/export/confirmation; retained history shows the original chosen requirement. Existing source/target revision locks, receipt binding and current-only download checks continue to apply.

Added a local JSON download of the loaded combined graph observation, including blocked previews. It retains the source/CSVW/review/target hashes and revision, selected policy/assessment and bounded graph report. The browser download time is explicitly distinguished from server validation time. The observation grants no approval and contains no RDF payload, credentials or reviewer confirmation. File-download failure preserves the existing preview/confirmation.

New combined graph report method: **5**. Coverage-selected policy assessment: **5**. Policies without the option retain methods 1–4 and their shapes; old receipt assessment paths do not require coverage evidence. RDF generator **34** requires a fresh current export, preserving older receipts.

Added [complete](../../examples/datasets/joint-source-coverage-complete.csv) and [incoming-only incomplete](../../examples/datasets/joint-source-coverage-incomplete.csv) manual fixtures using the existing synthetic ontology. Intended outcomes are respectively four subjects/eight triples with complete primary coverage, and four subjects/seven triples with data row 4 uncovered despite weak connectivity. These are specified manual expectations and have not been exercised as tests. See the [workflow and scope](../architecture/joint-source-coverage.md).

Final compilation passed:

- `npm.cmd run api:openapi`: core and API TypeScript builds and regeneration of `docs/api/openapi.json`.
- `npm.cmd run build -w @sodpub/frontend`: TypeScript and Vite production build, 152 modules transformed.
- `npm.cmd run typecheck -w @sodpub/worker`: dependent worker TypeScript check.

Functional/regression/browser/Docker/live portal tests remain deferred at the maintainer's request. No new test scenarios were written; two existing generator-version expectations were aligned with version 34 without executing their scenarios. Compilation does not establish graph-count correctness, browser download behavior or retained-receipt compatibility; these remain part of the later runtime/regression pass.
