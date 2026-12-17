# Retained RDF history verification — 2026-10-15

Scope: local working-tree changes after source version 1.144.2. No public release, remote CI, container run, live portal verification or empirical evaluation is claimed.

Implemented a read-only RDF export history and German/English controls; see [workflow and limits](../architecture/instance-rdf-history.md). Existing generator version `sodpub-instance-rdf-20` and retained receipts remain unchanged.

| Check | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API builds passed; OpenAPI regenerated with the history GET endpoint. |
| `npm.cmd run check` | Type checks passed in all four workspaces. |
| `node --test --test-name-pattern="combined export policy" scripts/testRowSubjectModels.mjs` | 1 passed: empty history creates no directory; two policies can both be current; old revisions become stale; original confirmations survive repeat export; damaged policy/assessment or Turtle is marked damaged; unavailable current data is unassessed. |
| `node --test --test-name-pattern="target rule" scripts/testTargetRowRelations.mjs` | 5 passed, including history availability with missing targets for unique-target, complete-coverage and cardinality policies. |
| `npm.cmd exec -w @sodpub/frontend -- playwright test combined-relations.spec.ts` | 1 passed against local API/Vite: history authorization and no-store, reload, current/stale policy display, real retained download and conflict after a later review removal. |
| `npm.cmd run build -w @sodpub/frontend` | TypeScript and Vite production build passed. |

The service fixtures use generated temporary jobs. The browser run uses its isolated test server and generated dataset. Retained receipt equality is checked across repeat requests and later source/review changes. These checks establish bounded local behavior; the history is neither a signature nor proof of external authenticity.
