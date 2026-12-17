# Named child resources — implementation note

Date: 2026-10-15. Scope: local source changes after version 1.144.2. **Functional/regression tests were not executed, following the maintainer's continuing instruction to prioritize programming without tests.** Earlier verification records do not validate these additions.

Implemented source:

- Strict canonical one-level child definitions, inherited simple/composite parent identities, separate prefixes, directly checked parent-link domains/ranges and independently checked child literal properties/value rules.
- Child IRI validation/examples and source/sibling overlap findings; export additionally refuses known separate-target and sibling IRI collisions. Every source row creates one named child per confirmed model, including rows with empty child literals.
- Source-owned bounded history with explicit acceptance/rejection/removal, actors/rationales/times, source/CSVW/parent/import snapshots and recomputed assessment binding. Stale or unavailable parent contexts retain source-history removals.
- Authenticated no-store API options/preview/review contracts and local audit events; atomic same-directory evidence replacement and ZIP-stale marking without CSVW changes.
- German/English guided editor with child class/link/column selection, existing value-rule controls, actual IRI examples, literal findings, history/removal and workbench pending-edit guards.
- Core/API RDF composition of up to four child models, nested-only export support, total statement bounds, combined graph-policy participation, child counts/property/datatype/rule summaries, confirmation snapshots and history-bound current-download invalidation.
- Example CSV/ontology/API definition, root README/changelog and architecture/status updates. The two existing generator-version expectations were aligned with version 25; no new test scenarios were added or run.

Compilation/document generation performed separately from tests:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Final core/API TypeScript builds passed; OpenAPI regenerated with child-model options/preview/review. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Frontend TypeScript check passed during implementation. |
| `npm.cmd run build -w @sodpub/frontend` | Final frontend TypeScript/Vite production build passed with the editor, history and nested export preview. |

The existing ZIP/checksum implementation was inspected: checksum creation lists the job files and ZIP creation archives the whole output directory. No new ZIP/container workflow was executed for this change.

Pending behavioral verification includes simple/composite identifier preservation, prefix normalization and long IRIs, direct/complex/missing ontology definitions, conditional parent types, all existing child value/datatype rules, empty-child semantics, bounded findings/records, unknown-field rejection, capacity limits, stale/corrupt histories, failed/concurrent/repeated confirmations, atomic writes, source-owned removal without source/model/import availability, actor/history retention, core collision refusal against all known target rows, nested-only serialization, graph count/policy semantics, current-download invalidation, immutable older receipts, ZIP/checksum inclusion and browser dirty-state/abort/error behavior. Existing parent mapping/relationship/publication workflows also need regression runs.

Current core assessment: `sodpub-nested-resources-1`. History/options schemas: `sodpub-nested-resource-reviews-1` / `sodpub-nested-resource-options-1`. RDF generator: `sodpub-instance-rdf-25`. Source version remains 1.144.2; no public release or empirical validation is claimed.

See [workflow, example, API and deliberate first-stage limits](../architecture/nested-resources.md). Deeper nesting, conditional child existence, blank nodes, child object-property mappings, target-graph traversal and portal instance publication remain open.
