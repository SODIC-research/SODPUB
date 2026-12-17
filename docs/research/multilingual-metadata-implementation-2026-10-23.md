# Multilingual publication metadata implementation — 2026-10-23

Unreleased source development after finalized 1.145.0. Tests are deferred at the maintainer's request; compilation does not establish functional correctness, browser behavior, compatibility or live portal acceptance.

The [architecture document](../architecture/multilingual-publication-metadata.md) defines the data fields, language policy, authoring workflow, bounds, draft recovery and portal semantics. Delivered source covers:

- shared browser/core normalization, bounded raw recovery forms and language-policy observations;
- dataset title/description/keyword language tags and manually authored additional variants in both DCAT graphs;
- metadata update/read capabilities, before/after evidence, materialization/completeness and unchanged explicit validation/signoff/package gates;
- bilingual authoring controls, API capability and save-response checks, tab-local/server/JSON recovery and legacy-checkpoint preservation;
- CKAN primary-field projection, two explicitly cleared/updated language extras and original multilingual RDF uploads; piveau uses its existing complete-RDF transfer;
- typed/generated API request and recovery schemas, editor artifacts and README/status/changelog updates.

## Compilation record

Local command output is retained under `data/implementation-multilingual-metadata-2026-10-23/`.

| Command / observation | Result |
|---|---|
| `npm run build` | Exit 0 for core, API, worker and frontend; `build-final.log`. Vite retains its existing large-chunk warning. |
| `npm run check` | Exit 0 for all four workspace TypeScript checks; `typecheck-final.log`. |
| `node services/api/dist/exportOpenApiSpec.js docs/api/openapi.json` | Exit 0; current metadata request and recovery schemas generated. |
| Finalized `sodpub-1.145.0-source.zip` SHA-256 | Still `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. |

Commands used `npm.cmd` under Windows PowerShell. This is compilation and artifact-generation evidence, not an executed metadata fixture or portal/browser test.

## Pending verification

No unit, functional API, browser, filesystem/concurrency or recovery tests were run or written for this increment. Earlier test counts in release notes and dated Unreleased records do not cover this source change. Pending checks include valid/invalid/alias/duplicate tags, exact legacy RDF bytes, language-aware round trips, bounds, pre-write refusal, explicit clearing, retained approvals and conflicting revisions, recovery/older API behavior, unknown write responses, CKAN payload/clearing behavior and complete piveau RDF transfer against local fixtures and live portals.

The normal development coordinator was confirmed live, then stopped using its existing `q` terminal control before rebuilding. It exited 0 and released API data ownership cleanly. No offline recovery, test job or live portal request was needed.

Normal `npm run dev` was restored under controlled terminal session `23254`. At restoration the API owner was PID `6600`, with development coordinator parent PID `10712`; `data/local-development/current.json` records the control handle and ownership reference. Use `q` followed by carriage return on that terminal for coordinated shutdown. The health route, authentication-configuration route and frontend root each returned HTTP 200. These reads establish service availability only; language editing, saving, official validation, browser recovery and portal transfer remain functionally untested for this increment.
