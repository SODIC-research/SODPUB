# Literal length verification — 2026-10-15

Scope: local working-tree changes after source version 1.144.2. These checks verify [reviewed literal lengths](../architecture/literal-length.md). No empirical effectiveness, remote CI, live portal verification or container run is claimed.

| Check | Result |
| --- | --- |
| `npm.cmd run api:openapi` | Core/API builds passed and OpenAPI regenerated with length bounds in property check/review schemas. |
| `npm.cmd run check` | Type checks passed in all four workspaces. |
| `node --test packages/core/dist/literalLength.test.js packages/core/dist/literalConstraints.test.js packages/core/dist/instanceRdf.test.js` | 23 passed. |
| `node --test --test-name-pattern="literal value rules" scripts/testImportedPropertyReviews.mjs` | 5 passed: plain, numeric, allowed-value, combined and length policies. |
| `npm.cmd exec -w @sodpub/frontend -- playwright test literal-length.spec.ts literal-allowed-values.spec.ts` | 2 passed against isolated local API/Vite servers. |
| `npm.cmd run build -w @sodpub/frontend` | TypeScript and Vite production build passed. |

Core checks cover canonical inclusive bounds, malformed/reversed/fractional limits, Unicode astral and combining characters, joined emoji, whitespace, signs and leading zeros. Empty cells remain governed by the required rule; maximum zero rejects nonempty values. Full counts survive the shared 20-finding limit. Combined value/datatype checks and independent RDF enforcement retain exact lexical values and the chosen bounds.

Service scenarios verify invalid-bound rejection, changed-bound confirmation conflicts, acceptance/rejection, current application integrity, saved policy/history, unchanged CSV bytes, RDF evidence/download, damaged review detection and explicit removal with retained rules. Existing rule combinations without length bounds retain their previous assessment versions.

Browser coverage verifies invalid/reversed inputs, actual measured lengths in short/long findings, blocked acceptance, confirmation reset on edits, saved-bound restoration after reload, restore controls, visible RDF summary and a successful current download. The existing allowed-value review/export/removal workflow also passes.

Length-selected assessments use `sodpub-ontology-applicability-11` with `sodpub-literal-constraints-4`; earlier policy combinations retain their existing versions. Current property options advertise the new capability through a changed revision. RDF generator `sodpub-instance-rdf-23` requires new current exports and preserves older receipts.
