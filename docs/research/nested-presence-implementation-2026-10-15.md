# Optional child presence and model drafts — implementation note

Date: 2026-10-15. Scope: local source changes after version 1.144.2, extending the [first named-child implementation](nested-resources-implementation-2026-10-15.md). **No functional/regression tests were executed, following the maintainer's continuing request to prioritize programming without tests.** Earlier behavioral verification does not validate these additions.

Implemented source:

- Canonical optional `presence` definitions with any/all exact nonempty conditions on one to eight distinct positional columns. No automatic criteria, trimming or special missing-token interpretation. Omission preserves the original every-row policy.
- Scoped child identity/domain/literal checks with source-row translation for IRI examples, datatype findings, required/unique/value-rule findings and duplicate `firstRow`. Primary subjects remain present in every source row.
- Full emitted/omitted counts and separately bounded excluded-row/populated-row findings. Excluding any nonempty mapped child value blocks acceptance and independent core materialization. Zero-child selections remain unaccepted. Original source cells stay unchanged.
- Method 2 only when presence is selected; method-1 report shape and original context namespace retained for unchanged every-row reviews. Same history/options schemas and source-owned stale removal. Canonical presence/report bind assessment tokens, active-model validation and history hashes.
- RDF generator 26 emits child links/types/literals only for present children, retains counts/rules/omitted-row summaries in preview/receipts and includes only actual child links in combined graph checks. Potential-statement limits remain conservative across all source rows. Older exports/receipts remain retained and require fresh current generation.
- German/English guided presence controls, source-row findings, nonempty-value refusal, explicit confirmation and export summaries. Imported/stale class/property IRIs unavailable in current selectable options stay labeled and block preview until corrected; ambiguous parent-link properties are excluded from choices.
- Browser-safe portable model draft schema `sodpub-nested-resource-template-1`, strict JSON fields/definition validation and 1 MiB UTF-8 bounds. Drafts include positional model/rules, without source data, ontology bytes, actor identity, decisions or approval tokens. Import validates current column bounds and retained-key identity, replaces only the draft, clears prior preview/confirmation/reviewer inputs and requires a fresh current server assessment. File loading blocks other draft edits/checks/saves; generation/unmount guards reject obsolete loads.
- Optional-address CSV/model-template example, OpenAPI definitions, README/changelog and current architecture/status updates. Two existing generator-version assertions now expect 26; no new test scenarios were added or run.

Compilation and document generation performed separately from tests:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API TypeScript builds passed and OpenAPI regenerated with presence definitions and scoped child-rule descriptions. |
| `npm.cmd run build -w @sodpub/frontend` | Frontend TypeScript/Vite production build passed, including presence controls, model transfer and export summaries (130 transformed modules). |

Pending behavioral verification includes definition bounds/canonical order/unknown fields, exact empty versus whitespace/0/NA/null, any/all rules, zero-child refusal, omission of populated child rows after the first twenty examples, original-row and duplicate-first-row translation, all existing literal/datatype criteria on selected rows, parent conditional types only on emitted rows, root/source/sibling/known-target identity checks, optional-only export counts/serialization, original method-1 history compatibility, stale/corrupt/repeated/concurrent decisions, graph policies with omitted children and isolated primary rows, revision/download invalidation and immutable older receipts.

Template verification remains pending for UTF-8 and byte/text bounds, every existing value rule, round trips, positional columns across datasets, missing current ontology definitions, retained-key refusal, unchanged drafts after errors, late-file cancellation, context changes, dirty-state coordination, fresh assessment/confirmation and download behavior. ZIP/checksum/container/portal execution was not repeated for this change. The documented optional-address triple counts and refusal examples are intended outcomes, not executed results.

Current nested assessments: method 1 without presence, method 2 with presence. History/options schemas remain version 1. RDF generator: `sodpub-instance-rdf-26`. Source version remains 1.144.2; no new release or empirical validation is claimed.

See [workflow, example, API and deliberate limits](../architecture/nested-resources.md). Deeper nesting, exact-value/numeric child-existence conditions, blank nodes, child object-property mappings, target-graph traversal and portal instance publication remain open.
