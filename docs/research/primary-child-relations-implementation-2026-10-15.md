# Primary-to-child relationships — implementation note

Date: 2026-10-15. Scope: local working tree after source version 1.144.2, extending [additional child relationships](nested-relations-implementation-2026-10-15.md). **No functional/regression tests were added or executed; tests remain deferred at the maintainer's request.** Compilation is not behavioral verification.

Implemented source:

- Make `sourceKey` optional to explicitly select primary row entities, matching the existing omitted-target convention. Require at least one child endpoint; reject empty/null keys, primary-to-primary definitions and per-selection acyclicity between distinct models. Keep canonical field order and duplicate-selection semantics for existing definitions.
- Resolve primary sources against existing emitted child targets through same-row identifiers or one to four ordered reference columns. Reuse independently checked target models/ancestors and the retained ontology. Every primary row is a source, including rows without their own children; optional references require an entirely empty tuple. Missing same-row targets remain unresolved even when references are optional.
- Use actual unconditional/conditional source types through the existing row inspector, preserving source and target row numbers, constraints, reference coverage and cardinality. Primary sources do not use child-presence filtering. No target entities are fabricated and no source values are rewritten.
- Preserve child-source assessment method `sodpub-nested-relations-1`, canonical report shape and context protocol. Primary-source assessments use `sodpub-nested-relations-2`; history replay checks the method against its definition. Review/history/options schemas remain version 1 and stored decisions are not rewritten. Existing stale checks, bounded histories, locks, explicit decisions and model-independent removal remain in place.
- Add an explicit primary-source choice with guidance on all-row/optional-target behavior. Require a chosen child endpoint before preview. Show unconditional classes and expandable conditional rules for both endpoints in preview and RDF evidence, alongside per-row type findings. Existing unavailable choices, dirty/request guards and explicit confirmation remain in place.
- Use generator `sodpub-instance-rdf-30`. Primary-to-child edges retain the relationship/target-child keys and participate in cycle, connectivity and distinct-incoming-source analysis. Existing conservative statement and preview/output limits apply. Generator changes require a fresh current export; old immutable receipts remain retained.
- Update strict OpenAPI definitions, endpoint descriptions, README/status/architecture guides and synthetic CSV/ontology/raw definition examples. Only two existing generator-version assertions were aligned to 30; no test scenarios were added or run.

Compilation performed:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core and API TypeScript builds passed; OpenAPI regenerated with optional source and mandatory child-endpoint constraints. |
| `npm.cmd run build -w @sodpub/frontend` | TypeScript and Vite production build passed; 137 modules transformed. |

Pending behavioral verification includes omitted/empty/null source keys, both primary endpoints, unavailable child targets, duplicate canonical selections, same-row and composite cross-row resolution, leading zeros, wholly/partly empty references, root rows without children, child-target absence, required references across all primary rows and actual conditional source domain checks.

Existing method-1 assessment/context compatibility, method-2 history replay, changed source/model/child-history invalidation, explicit reacceptance/rejection/removal, concurrent decisions, browser choice/reset/dirty/abort handling, retained class-rule display, combined graph policies, export/download revision changes and old receipts require execution. No API/browser workflows, ZIP/checksum checks, containers, portals or empirical evaluation were run.

The [example](../architecture/nested-relations.md#primary-to-child-example) describes intended results: nine entities, twenty-seven triples, two primary-to-child links and one optional empty reference. Intended connectivity/acyclicity and incoming-source findings have not been executed. Source version remains 1.144.2; no release is claimed.

Cross-dataset child targets, multivalued references, shared-child identity, deeper hierarchies, broader graph restrictions and target-graph traversal remain open.
