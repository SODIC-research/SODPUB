# Joint target-use verification — 2026-10-15

Scope: local changes after source version 1.144.2. This is technical verification of [joint incoming-source limits](../architecture/joint-target-use.md), not empirical validation, remote CI, a container run or live portal verification.

| Check | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API builds passed and OpenAPI regenerated with the maximum in preview and export contracts. |
| `npm.cmd run check` | Type checks passed in all four workspaces. |
| `node --test packages/core/dist/combinedGraphPolicy.test.js packages/core/dist/combinedRelationGraph.test.js packages/core/dist/instanceRdf.test.js packages/core/dist/numericClasses.test.js` | 23 passed. |
| `node --test --test-name-pattern="joint incoming-source\|combined export policy" scripts/testRowSubjectModels.mjs` | 2 passed. |
| `npm.cmd exec -w @sodpub/frontend -- playwright test incoming-sources.spec.ts combined-relations.spec.ts` | 2 passed against isolated local API/Vite servers. |
| `npm.cmd run build -w @sodpub/frontend` | TypeScript and Vite production build passed. |

Core checks cover canonical bounds including zero, malformed limits, repeated source/target pairs across properties, complete violation counts beyond 20 examples, deterministic example ordering, separate-target links and independent RDF enforcement. A convergence across two individually unique mappings is rejected with maximum 1 and allowed with maximum 2. Joint acyclicity remains independently enforced; the combined graph's long-chain regression still passes.

Service checks verify preview/confirmation binding, failed generation, retained policy/history, successful current downloads, damaged policy/assessment/report rejection and unchanged receipts after a later model change. Existing cycle-policy and export-history behavior is covered alongside the new rule.

Browser checks verify invalid inputs, failed preview with target findings, generation blocking, fresh confirmation after changing the limit, combined rule success, mismatch rejection, retained maximum after reload and a real Turtle download. The existing cycle/export-history workflow also passes.

The updated analysis uses `sodpub-combined-relation-graph-2` and RDF generator `sodpub-instance-rdf-21`. Existing acyclicity-only assessment evidence remains version 1; choosing a maximum uses policy assessment version 2. Old exports remain retained and need a fresh current export after the generator change.
