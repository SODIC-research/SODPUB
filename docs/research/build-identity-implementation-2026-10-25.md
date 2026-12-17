# Node/Docker build identity implementation — 2026-10-25

## Scope and status

This **Unreleased increment after finalized 1.145.0** implements selected build/source/output identification toward the [30 November delivery target](../technical-delivery-2026-11-30.md). Source compilation, local metadata generation and static checks are observed. New API file-verification behavior, browser rendering/download, Docker builds, remote CI and real deployment behavior remain unexecuted. Functional tests resume in the maintainer's planned 23–30 November window.

The [operation guide](../architecture/build-deployment-identity.md) separates recorded metadata, explicit current file observations and actual image/deployment evidence. Neither a version string nor a checksum is presented as a signed build origin, complete executable environment or proof of scientific effectiveness.

## Implemented connections

- A standalone dependency-free Node generator captures exact bounded selected source/output files, common source identity, component output identities, version/mode, builder Node/platform/architecture and declared pinned base-image references. It rechecks inventories before writing. Workspace/version changes outside the defined scope refuse generation.
- The existing root build invokes generation after five workspace builds. Existing clean also removes the ignored `.sodpub-build` cache. No root alias or dependency was added.
- API/worker Dockerfiles record after restoring the original lockfile. Frontend records after compilation and publishes a summary without source paths; its full record remains outside the web root. Monitor's builder receives common public inputs, while its final runtime remains independent of API/core/data stores and carries its own record.
- An auditor-level GET distinguishes absent/invalid/unavailable/valid records and source-TypeScript versus compiled-JavaScript execution. An explicit optional complete file scan checks changed/missing/additional entries, handles cancellation/deadlines, bounds findings and preserves complete counts when available. It makes no Docker, environment, job, network or data-store mutation.
- The bilingual service-dashboard panel checks bounded schema/identity data, explicitly initiates file verification and compares frontend/API recorded source declarations. It preserves authentication/context/cancellation guards and offers JSON observations. Matching source declarations do not prove actual frontend assets or a common data installation.
- Generated OpenAPI includes the query, response schemas and observation limits. Source inventory recognizes the new modules/script. CI/release definitions retain only generated metadata JSON paths, including the hidden directory explicitly, for 90 days. The lifecycle matrix records its API build; other full builds retain all four records. No workflow was dispatched or pushed.

The [Docker context documentation](https://docs.docker.com/build/concepts/context/) was consulted for selected context/ignore behavior. The existing [upload-artifact v4 documentation](https://github.com/actions/upload-artifact/tree/v4#uploading-hidden-files) confirms explicit hidden-file inclusion and retention configuration. These are source references, not evidence of a successful Docker/CI execution.

## Observed results

Private/generated evidence is under `data/implementation-build-identity-2026-10-25/`. Original generated manifests and frontend summary were copied into its `manifests/` directory before future builds/clean could replace the cache.

| Check | Observed result | Boundary |
|---|---|---|
| Final `npm run build` | Exit 0; five workspaces and four metadata records | Existing Vite large-chunk warning remains; no CSV/workflow processing or test. |
| `npm run check` | Exit 0 | Type/syntax checking only. |
| OpenAPI generation | Exit 0 | New response/query documented; no endpoint request. |
| `docker compose --profile monitor config --quiet` | Exit 0 | Static configuration parsing only; no build/pull/start. |
| Actual build-document inspection | Four consistent inventory/identity checksums, one shared source identity | Static JSON/byte observations only; not the new API verifier. |
| Collector/protocol comparison | Input roots, fixed files and component output scopes match | TypeScript syntax-tree/literal inspection; no simulated input fixture. |
| Versions | Root and five workspaces remain 1.145.0 | No source archive regenerated. |

The recorded common source identity after the final standalone-generator guard update is `6ca080bb25a7575a98d423f0ec76f62b6814849c3b2eeb994c5047029201a646`: **961 selected files / 12,443,986 bytes** in this local build. The final metadata refresh exited 0; the compiled TypeScript sources were unchanged after the successful full build/type check. Output scopes are API **1,944 files / 11,036,675 bytes**, worker **1,446 / 7,437,666**, frontend **33 / 1,944,270**, monitor **20 / 76,361**. Counts describe the selected manifests, not lines of code, application quality, measured availability or complete installed image filesystems.

`build-artifact-inspection.json` records exact component manifest hashes, identities, counts and the static consistency observations. API/worker/core generated files, source maps and declarations belong to their defined output inventories; the public frontend summary is deliberately excluded from its own output digest. Full metadata document sizes stay below 4 MiB, with API/browser summaries bounded separately.

## Deferred evidence and remaining work

No unit, functional, fixture, browser, container, fault-injection, corruption, recovery or ranking test was added or run. The new API endpoint, full current-file checker and UI were not exercised by the agent. Workflow YAML/source was inspected, but remote jobs/artifact upload were not executed. Source generation success cannot establish filesystem cancellation, malformed-record handling, drift classification, browser layout or real Docker context/runtime behavior.

Real image IDs/digests, installed dependency bytes, external runtime/configuration/volume/profile/service state, signed provenance and complete environment preservation remain further deployment work. Metadata mode/base references are declarations about capture inputs rather than actual container attestation. The cache is mutable and workflow artifacts expire; chosen final evidence requires separate durable preservation for the survey, journal papers and dissertation.

This increment does not compute survey rankings or change their scope. It supplies version/build evidence for later comparing SODPUB under the same documented criteria as other tools. Root README, implementation status, changelog and npm/operations documentation retain the distinction between source implementation and executed verification. The finalized source ZIP remains pinned to `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`.

Normal API/frontend development was restored after source edits through one coordinated `npm run dev` session. Before startup, process/port observations and both possible data-directory claims were absent. After the coordinator's normal guarded initial reload, the active API claim mapped to its direct API child and the frontend to a sibling child. The existing health, access-configuration and frontend addresses each returned HTTP 200. Session/claim identifiers and the controlled stop method are retained in the private development record. Such observations do not verify this new feature.

The final static source/document record covers 29 file fingerprints, root plus five workspace versions, unchanged dependency sections, no added/removed npm aliases, only the intended `build`/`clean` script changes, existing local documentation targets and the unchanged finalized archive hash. These observations and the refreshed original build documents are preserved separately from normal startup evidence.
