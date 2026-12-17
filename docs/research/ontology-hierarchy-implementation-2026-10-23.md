# Named local RDFS hierarchy implementation — 2026-10-23

Unreleased implementation after finalized source 1.145.0. The finalized source ZIP is unchanged. The current development priority is implementation; tests were explicitly deferred by the maintainer for this increment.

## Delivered source

- Core named subclass/subproperty traversal with deterministic shortest paths, cycles, per-source boundaries, unsupported-edge handling, bounded report construction and optional compact observations/proof examples.
- Explicit import mode and policy-bound identifiers; retained-source reads preserve the chosen interpretation and existing direct-mode imports retain their identifiers and shapes.
- Literal mapping comparison/application/revalidation, primary/child/nested relationships and separate cross-dataset source/target reasoning contexts.
- Bilingual import-mode controls, own/effective property declarations, inherited-property paths, class proof examples, hierarchy-aware result labels and shared unfinished-input/busy guards.
- Synthetic administrative hierarchy and exact-string CSV examples; generated API request documentation and architecture/status updates.

The [architecture document](../architecture/ontology-hierarchies.md) defines the exact policy and limits. This is a local named RDFS applicability feature, not a complete RDFS/OWL reasoner or independently evaluated automatic alignment system. Actual emitted RDF still uses the reviewed types and chosen predicates.

## Compilation evidence

Evidence is retained locally in `data/implementation-ontology-hierarchy-2026-10-23/`. Compilation covers the current TypeScript/API/frontend integration; it does not establish functional behavior, compatibility or browser correctness.

| Command | Result |
|---|---|
| `npm run build` | Exit 0 for core, API, worker and frontend; `build-final.log`. Vite retains its large-chunk warning. |
| `npm run check` | Exit 0 for all four workspace TypeScript checks; `typecheck-final.log`. |
| Final frontend follow-up | Exit 0 for frontend type checking and production build after adding child-range/literal proof displays and explicit direct-mode labels for the other relationship endpoint; `frontend-typecheck-final.log` and `frontend-build-final.log`. |
| `node services/api/dist/exportOpenApiSpec.js docs/api/openapi.json` | Exit 0; request documentation regenerated from the compiled source. |
| Finalized `sodpub-1.145.0-source.zip` SHA-256 | Still `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. |

Commands used `npm.cmd` under Windows PowerShell. A first ad-hoc Node `-e` command for reading service HTTP statuses failed because legacy PowerShell removed its string quotes; the later PowerShell HTTP reads completed successfully. This was an operational command correction, not an application test or source failure.

## Deferred checks

No unit, functional API, browser, filesystem/concurrency or recovery tests were run or added for this increment. Earlier dated 1.145.0 and Unreleased test counts apply only to their recorded source/scope. Pending coverage includes direct-mode report/identifier compatibility, subclass/property chains and cycles, conjunction, unsupported edges, resource limits, conditional row classes, independent source/target imports, child hierarchies, retained decision revalidation, exact RDF output and UI navigation/context changes.

The ordinary local development services were stopped through the existing coordinator's `q` control before rebuilding, releasing API data ownership cleanly. No offline ownership recovery was necessary.

Normal `npm run dev` was restored after compilation under controlled terminal session `86296`. At restoration the API owner was PID `20804`, with coordinator parent PID `17576`; the control handle and ownership reference are recorded in `data/local-development/current.json`. Use `q` followed by carriage return on that terminal for a coordinated stop. The public health route, authentication-configuration route and frontend root each returned HTTP 200. These reads establish local service availability only; no hierarchy fixture, model mutation, browser interaction or functional suite was executed.
