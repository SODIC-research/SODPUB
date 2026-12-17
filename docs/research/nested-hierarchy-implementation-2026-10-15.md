# Reviewed child hierarchies — implementation note

Date: 2026-10-15. Scope: local source changes after version 1.144.2, extending [named children](nested-resources-implementation-2026-10-15.md), [optional presence/model drafts](nested-presence-implementation-2026-10-15.md) and [conditional child existence](conditional-children-implementation-2026-10-15.md). **No functional/regression tests were executed, following the maintainer's continuing request to prioritize programming without tests.** Earlier behavioral verification does not validate this addition.

Implemented source:

- Optional canonical `parentKey` linking a child model to another accepted child model. Maximum three child levels and four active models overall. Pure topology helpers reject self/cyclic/missing parents, duplicates and excessive depth; stable topological composition preserves input order at the same depth. Upstream edits cannot make existing descendants too deep.
- Independent ancestor ontology/identity/presence/literal checks. Descendants inherit all ancestor presence plus their own rule, retain the primary source identifier tuple, check domains against the actual direct-parent class and emit links from its actual IRI. Every level uses the same retained ontology; source values remain unchanged.
- Scoped required/unique/datatype/value rules with original-row findings and duplicate-first-row translation retained. Own numeric presence conditions remain checked across every source row even when ancestors are absent. Omitted nonempty descendant values and zero-child selections remain blocked. Excluded examples identify absent ancestor keys.
- Method 4 only when `parentKey` is selected. Earlier direct-child methods 1/2/3 retain their definition/report shape and original context namespace. Hierarchy summaries retain depth, actual direct-parent definition, ancestor keys/classes/prefixes and absent-ancestor row counts.
- Exact ancestor accepted-record bindings by key, one-based history index, SHA-256, actor and timestamp. History replay validates bindings against ancestors active at each decision, and current checks recompute them. Repeated parent decisions change the index even if their record values are otherwise identical. Changed ancestor reviews stale dependent decisions; renewal proceeds from ancestors to descendants.
- Dependency-safe removal enforced in API/history/frontend: direct children must be removed or explicitly reparented first. Leaf removal retains the source-history revision path without current source/model/ontology availability. History/options/template schemas remain version 1; options add model depth/direct dependent keys and advertised limits. Source snapshots retain the primary row model separately from actual parent definitions.
- German/English parent selector excluding stale/cyclic/excessively deep choices, retained unavailable-parent labels, inherited-presence labels, depth/absence summaries, bound ancestor reviews and direct dependent-removal guidance. Portable drafts can retain parent keys but do not import ancestors or their decisions; renewed current preview/confirmation is required.
- RDF generator 28 independently validates the complete topology and semantic scope, materializes ancestors before descendants, checks root/ancestor/sibling/known-target IRI collisions and includes actual links at every level in combined graph policies. Counts, hierarchy/presence summaries and compact ancestor-review evidence enter previews/receipts. Conservative potential-statement and output/evidence bounds remain unchanged. Older receipts remain retained and need fresh current generation/confirmation.
- Synthetic three-level CSV/ontology/templates, root README/changelog/current architecture/status and OpenAPI updates. Two existing generator-version assertions now expect 28; no new test scenarios were added or run.

Compilation and documentation performed separately from tests:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Final core/API TypeScript builds passed; OpenAPI regenerated with parent keys, dependency/removal scope and updated descriptions. |
| `npm.cmd run typecheck -w @sodpub/frontend` | Frontend TypeScript check passed during implementation. |
| `npm.cmd run build -w @sodpub/frontend` | Frontend TypeScript/Vite production build passed with parent selection, inherited presence, history/export ancestor evidence and dependency-removal guards (134 transformed modules). |

Pending behavioral verification includes schema/canonical/size/model/depth limits, self/cyclic/missing references, upstream reparenting with existing deep descendants, unordered core input, independent same-ontology checks, direct-parent domain/IRI selection, root conditional classes versus child classes, inherited/own nonempty/AND/OR presence, numeric errors beneath absent ancestors, populated omitted descendant refusal, zero-child refusal and every existing literal/datatype rule on emitted rows.

Further pending cases include original-row/duplicate-first-row examples, root/ancestor/sibling/unused-known-target collisions, exact hierarchy/triple/value/reference counts, combined policies with isolated roots, method-1/2/3 history compatibility, historical ancestor hashes/decision indices, repeated identical reviews, upward edits and downward stale propagation, leaf-first removal without current context, reparenting, malformed/concurrent/failed decisions, current-download invalidation and immutable older receipts.

Browser pending-edit/abort/context handling, missing/stale parent choices, hierarchy template round trips and late file loads still require execution. Container/ZIP/checksum/portal workflows were not repeated. The three-level geography example's three primary people, six children, nine entities overall and twenty-five triples describe intended output, not an executed result. It performs no CRS lookup, coordinate transformation or entity merging.

Current nested assessments: methods 1/2/3 for direct primary-parent models; method 4 when `parentKey` is selected. History/options/template schemas remain version 1. RDF generator: `sodpub-instance-rdf-28`. Source version remains 1.144.2; no release or empirical validation is claimed.

See [workflow, three-level example, API and limits](../architecture/nested-resources.md). Nesting beyond three child levels, shared-child identity, grouped/negated conditions, arbitrary child-to-child/cross-dataset references, blank nodes, target-graph traversal and portal instance publication remain open.
