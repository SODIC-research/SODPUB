# Mapping assistance — implementation note

Date: 2026-10-15. Scope: local working-tree additions after source version 1.144.2. **No core, service, browser, integration or container tests were added or executed for this change, following the maintainer's explicit request.** Existing verification records do not validate this new functionality.

Implemented:

- Core lexical profiling of one positional column with exact counts, distinctness, observed code-point lengths, full-cell ASCII categories, whitespace, leading zeros and deterministic bounded frequency previews.
- Explicit profile-based rule drafts for observed length bounds, a complete bounded allowed-value list and a matching ASCII character set. Other criteria remain intact; fresh individual assessment and explicit confirmation are required.
- Search over imported property IRIs, labels, declared domains and ranges, with a supported-literal display filter that preserves the current selection.
- Revision-bound read-only property comparison using the existing applicability implementation for up to ten explicitly requested candidates under the same model/data/rules. No ranking, assignments or review decisions.
- German/English profile/comparison panels, explicit limits/errors, context-change cancellation and JSON downloads of already loaded observations with time, revision and source/CSVW hashes.
- Authenticated no-store route registrations, API contracts, root README/changelog/status updates and illustrative dataset/ontology.

Compilation/document generation performed independently of tests:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API TypeScript builds passed; OpenAPI regenerated with profile and comparison routes. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Frontend TypeScript check passed. |
| `npm.cmd run build -w @sodpub/frontend` | Final frontend TypeScript/Vite production build passed, including JSON snapshot downloads. |

Behavioral verification remains pending for exact Unicode/whitespace/empty/distinct/frequency counts; shared lexical-helper behavior; long values and bounded previews; complete-list drafting without truncation; observations versus future validity; response/row/data limits; authorization/no-store; stale source/model/import/review contexts; candidate order and unknown-property rejection; common policy application; conditional row-domain summaries and nullable mismatch counts; filter selection preservation; async cancellation; draft confirmation resets; and JSON snapshot downloads. Existing mapping, rule-template, review, publication-integrity and RDF workflows also need regression runs.

Profile method: `sodpub-literal-column-profile-1`. API response schemas: `sodpub-row-column-profile-1` and `sodpub-property-comparison-1`. RDF generator remains `sodpub-instance-rdf-24`; no new export policy, scoring version, catalog or retained review method is introduced. The new routes are read-only under the existing single-process job metadata lock.

See [workflow, illustrative expectations and API scope](../architecture/mapping-assistance.md). No empirical validation, public release, live portal verification or external publication is claimed.
