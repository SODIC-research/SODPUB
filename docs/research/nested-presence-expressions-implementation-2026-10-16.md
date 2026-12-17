# Grouped child presence and source-row explanations — implementation note

Date: 2026-10-16. Scope: local working tree after source version 1.144.2. **No functional/regression tests were added or executed, following the maintainer's request.** Two existing generator-version assertions were aligned to 31; compilation is separate from behavioral verification.

Implemented source:

- Extract unchanged leaf criteria into a shared module; retain the existing text/decimal/nonempty normalization and lexical matching. Add bounded `expression` presence with condition, AND/OR group and NOT nodes: four levels including root, eight leaf occurrences, 24 nodes and eight operands per group. Canonically sort group operands, reject duplicate normalized siblings, retain grouping and distinguish repeated criteria in different branches.
- Preserve earlier formats, method-1/2/3/4 report/context bindings and history schemas. Own expression presence uses method 5 directly under primary entities and method 6 with `parentKey`; inherited expression ancestors remain bound by exact accepted records. Existing stale/reconfirmation/removal paths and source-owned recovery remain in place.
- Inspect every numeric leaf across every original row, including NOT, short-circuited branches and absent ancestors. Retain unique invalid-row counts, per-occurrence numeric counts/paths and bounded findings. Empty numeric criteria are false and can become true under NOT; explicit nonempty can restrict missing values. Excluded populated child values and zero-child selections remain blocked.
- Add root/node/leaf match counts and per-node excluded-row results with canonical original-row paths. Guided bilingual editing enforces structural budgets, reuses existing leaf controls, supports subgroup/negation changes and shows canonical trees in preview/history/RDF. Child templates accept expressions without importing a confirmation.
- Add pure source-row explanation plus authenticated no-store `POST /api/jobs/:jobId/nested-resources/explain-row`. Recompute the full assessment under the source lock and bind exact revision/assessment tokens; allow explanations for failing previews without approving them. Return own/ancestor presence, original cell excerpts up to 200 UTF-16 units, numeric validity, excluded values and at most 64 KiB total. Invalid row/input returns 400; changed bindings return 409.
- Add arbitrary-row selection beyond bounded examples and loaded JSON observation download with time/source/CSVW/preview bindings. Clear obsolete results, abort late requests and block competing model/import/review/workbench operations during loading. Read-only observations do not mutate reviews, CSVW or ZIP state. Existing model requests now participate in the same dirty/request guards.
- RDF generator `sodpub-instance-rdf-31` independently rechecks expressions, ancestors, numeric and literal/source constraints, with unchanged statement/output/evidence limits. Old receipts stay retained and new current exports require confirmation. Add strict OpenAPI contracts, API descriptors, grouped-address/negated-geolocation templates and scope/status/changelog documentation.

Compilation performed:

| Command | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Final core/API TypeScript builds passed; OpenAPI regenerated with bounded expression schemas and exact preview-bound row explanations. |
| `npm.cmd run build -w @sodpub/frontend` | Final TypeScript/Vite production build passed, 145 modules transformed; includes rule-tree editing, node/row reports and JSON observation download. |

Pending behavioral verification covers all structural bounds/operators/unknown fields, canonical equivalence and sibling duplicates, repeated branch criteria, exact text/empty/nonempty/decimal matching, numeric invalidity in negated and skipped branches, source-row/path remapping, inherited presence, zero/excluded-populated children, legacy assessment compatibility and expression templates.

History replay/staleness/ancestor bindings, explicit reacceptance/removal, independent RDF refusal/counts/collisions/graph policies, immutable old receipts, strict API/body/role/context/response bounds and concurrent requests remain to be exercised. Browser editing/conversion/budget/dirty/abort/late-context behavior, arbitrary-row selection, invalid numeric emphasis and JSON snapshot downloads also await execution.

The examples describe intended outputs (grouped-address: eight entities/fourteen triples; negated geography hierarchy: nine entities/twenty-five triples). They have not been executed. ZIP/checksum/container/portal workflows and empirical evaluation were not run. Source version remains 1.144.2; no release is claimed. See [workflow, API and examples](../architecture/nested-presence-expressions.md).
