# Connected export verification — 2026-10-15

Scope: local working-tree changes after source version 1.144.2. These checks verify [source graph connectivity](../architecture/connected-export.md); they do not establish empirical effectiveness, remote CI, container behavior or live portal acceptance.

| Check | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API builds passed; OpenAPI regenerated with connectivity in preview and export contracts. |
| `npm.cmd run check` | Type checks passed in all four workspaces. |
| Targeted core files listed below | 26 passed. |
| Three targeted row-model service scenarios listed below | 3 passed. |
| `npm.cmd exec -w @sodpub/frontend -- playwright test connected-export.spec.ts incoming-sources.spec.ts combined-relations.spec.ts` | 3 passed against isolated local API/Vite servers. |
| `npm.cmd run build -w @sodpub/frontend` | TypeScript and Vite production build passed. |

Core command:

```powershell
node --test packages/core/dist/combinedGraphPolicy.test.js packages/core/dist/combinedRelationGraph.test.js packages/core/dist/instanceRdf.test.js packages/core/dist/numericClasses.test.js
```

Service command:

```powershell
node --test --test-name-pattern="connected export policy|joint incoming-source|combined export policy" scripts/testRowSubjectModels.mjs
```

Core checks cover canonical flags, missing evidence, weak rather than directed connectivity, isolated source rows, self loops, empty/single-node graphs, literal-only exports, unused separate targets, deterministic bounded component findings and independent enforcement together with cycle and incoming-source rules. Existing long-chain, cycle, literal and numeric-class checks also pass.

Service checks bind connectivity to the exact preview/confirmation, reject a disconnected export before retaining artifacts, allow a confirmed connected revision, expose its retained policy in history, reject damaged policy/assessment/report evidence and preserve original receipts after source-model changes. Existing target-use and cycle-policy/history scenarios pass alongside it.

Browser checks show two components and one isolated source row before an additional mapping, retain visible failed findings, block generation, and show one component after the reviewed bridge is added. The combined connectivity/acyclicity/incoming-source policy passes confirmation, mismatch rejection, reload, retained-history display and real Turtle download. Existing cycle and incoming-source browser workflows pass as regressions.

The current graph report uses `sodpub-combined-relation-graph-3`; connectivity-selected assessments use `sodpub-combined-graph-policy-3`. Other selected policies retain their previous assessment versions. RDF generator `sodpub-instance-rdf-22` requires fresh current exports and preserves older receipts unchanged.
