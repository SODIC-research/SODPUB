# Conditional child existence — implementation note

Date: 2026-10-15. Scope: local source changes after version 1.144.2, extending [named children](nested-resources-implementation-2026-10-15.md) and [optional presence/model drafts](nested-presence-implementation-2026-10-15.md). **No functional/regression tests were executed, following the maintainer's continuing request to prioritize programming without tests.** Earlier behavioral verification does not validate this addition.

Implemented source:

- Browser-safe canonical presence definitions for `all-conditions` / `any-conditions`, with one to four exact-text, explicit exact-decimal-range or nonempty criteria. Exact text permits an intentional empty string and preserves case/whitespace. Canonical predicate ordering and numeric-bound normalization reject equivalent duplicates while permitting different criteria on the same column.
- Shared source-row matching and a separate full-row condition report. Every numeric condition is inspected, independently of AND/OR short-circuit matching. Empty numeric cells are nonmatches with separate counts. Invalid nonempty numeric cells block acceptance and independent core export, even when another criterion already determines a row's presence.
- Per-condition match/empty/invalid counts; total numeric invalid-row/value counts; twenty bounded original-row numeric findings with condition/column positions and truncated-value markers. Excluded-row examples and populated-row findings retain every criterion's result to explain absence.
- Existing scoped child identity/domain/literal rules, original-row/duplicate-first-row translation, omitted-populated-row refusal, zero-child refusal, root entities, collision checks and conservative total statement bounds preserved. No source values are rewritten or automatically corrected.
- Assessment method 3 only for the new condition modes. Method-1/2 definitions/report shapes and original context namespace remain unchanged. Existing history/options/template schemas remain version 1; canonical conditions and reports bind review tokens, active-model validation, template drafts and RDF revisions/evidence. Source-owned stale removal remains available.
- German/English presence editor with AND/OR selection, criterion kind/column/value controls, inclusive/exclusive numeric endpoints, incomplete/duplicate-rule guidance, retained summaries and explained findings in both child preview and RDF export. Previously selected nonempty columns that disappear from the source are shown and explicitly removable.
- RDF generator 27 independently rechecks all conditions and emits only selected child links/types/literals, retaining summaries/findings in receipts and actual links in combined graph policies. Older receipts remain unchanged; fresh current generation/confirmation is required.
- OpenAPI strict union contracts for nonempty-column versus condition modes and criterion alternatives; authenticated route descriptions, root README/changelog/status and current architecture guides updated. Conditional-address CSV/template added. Two existing generator-version assertions now expect 27; no new test scenarios were added or run.

Compilation and documentation performed separately from tests:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API TypeScript builds passed; OpenAPI regenerated with strict conditional presence contracts and updated descriptions. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Frontend TypeScript check passed during implementation. |
| `npm.cmd run build -w @sodpub/frontend` | Frontend TypeScript/Vite production build passed with the new condition editor, history/export summaries and original-row explanations (132 transformed modules). |

Pending behavioral verification includes all schema/column/condition/value/size limits, unknown fields and mixed criteria, empty/exact/whitespace/case-sensitive matching, inclusive/exclusive arbitrary-precision decimal boundaries, invalid/reversed numeric intervals, numeric empty/nonempty-invalid handling and all-row inspection under AND/OR, equivalent duplicate rejection, same-column alternatives, canonical order and condition indices, row/exclusion/count truncation, late numeric failures beyond the first twenty examples, unchanged method-1/2 history compatibility, source-owned stale removals and malformed/concurrent/repeated confirmations.

Template round trips, dirty-state/context/file-cancellation handling, missing ontology choices, original-row and duplicate-first-row findings, independent core refusal, nested-only triple counts, combined graph policies with retained isolated roots, target/source/sibling collision checks, revision/current-download invalidation and immutable older receipts also remain to be exercised. Container/ZIP/checksum/portal execution was not repeated. The example's five primary people, two address children and thirteen triples describe intended output, not an executed result.

Current nested assessments: method 1 without presence, method 2 with nonempty-column presence, method 3 with AND/OR conditions. History/options/template schemas remain version 1. RDF generator: `sodpub-instance-rdf-27`. Source version remains 1.144.2; no new release or empirical validation is claimed.

See [workflow, conditional example, API and limits](../architecture/nested-resources.md). Deeper nesting, grouped/negated boolean expressions, blank nodes, child object-property mappings, target-graph traversal and portal instance publication remain open.
