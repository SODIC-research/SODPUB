# CSV review discovery and journal preservation: implementation record, 4 November 2026

Status: **Unreleased source implementation; new functional/API/browser/storage/recovery/resource/Node/Docker behavior unverified.** The [architecture](../architecture/csv-review-resumption.md) defines exact scope and finite bounds. This follows the [paged review implementation](paged-review-implementation-2026-11-04.md).

## Connected implementation

- Owner/source-bound original-intent reading shared by ordinary journal checks and independent server discovery. Complete bounded namespace scan, stable revision-bound pages and generic unattributable-prefix reporting preserve account isolation and avoid an empty-success interpretation of unreadable storage.
- Read-only workspace observation without source-page serialization. Complete source/head-bound private snapshot export performs fresh full journal replay and twice-read original-file proof checks. Raw UTF-8 text, including original whitespace/BOM, is preserved; original personal actor fields remain private.
- Bounded 256-MiB encoded export admission counts JSON escaping before large serialization. Explicit browser download binds job/workspace/source/head/schema/length/SHA-256; proof headers are exposed to the ordinary separate frontend origin.
- Bilingual server-review library in global saved work and the selected paged editor. It works independently of complete job labels/browser notes, preserves pending-request ownership, applies existing dirty guards, selects current jobs and deliberately adopts a pointer to the original workspace without importing/submitting decisions.
- API descriptors/OpenAPI and delivery documentation cover the three new read-only paths and three schemas. Existing operation kinds, publication rules, package versions, root scripts/dependencies and Docker policy are unchanged.

## Work admission and verification boundary

The previous paged-review implementation left development terminal **69370** cleanly stopped through supported `q` with exit **0**. Fresh native observation on **4 November, 18:46:09 UTC** showed no Node process or listener on 8080/5173. The actual `.api-owner.json`, `.api-owner-maintenance.json` and `.api-restore-in-progress.json` paths were separately absent before these edits. Private original copies and observations are retained in `data/implementation-review-resumption-2026-11-04/`. No force kill, manual ownership removal or recovery takeover was used.

Initial core/API compilation and frontend type checks passed. New readers, catalog guards, constructors, snapshots, endpoints, examples, downloads or browser recovery are not invoked as verification. Final existing build/type/specification and builtin-only file/crypto/schema observations are recorded after completion. Ordinary development restoration is separate and, if performed, uses only the existing API `/health`, `/api/auth/config` and frontend `/` once each.

## Completed compilation and static observations

| Existing command | Observed UTC completion, 4 November | Exit |
|---|---|---|
| `npm.cmd run build` | 19:07:22 | 0 |
| `npm.cmd run check` | 19:09:10 | 0 |
| `node services/api/dist/exportOpenApiSpec.js docs/api/openapi.json` | 19:07:33 | 0 |

The final build includes the central core endpoint catalog as well as the actual route registrations and OpenAPI schema/operation definitions. Builtin-only inspection explicitly requires all three expected new GET paths, rather than inferring their presence from a successful build. The exported specification adds three paths/operations and three schemas, removes no path and contains no unresolved local schema reference. Vite transforms 406 modules and retains its large-chunk advisory; no browser or resource measurement follows from that observation.

Raw filesystem/crypto/schema inspection at **19:09:13 UTC** checked **3,592 actual source/output files**, **51 selected fingerprints** and **10 changed/added compiled non-frontend modules**. All four component source/output identities, hash groups and file/byte totals match actual bytes. Common source: **1,163 files / 14,384,465 bytes**, SHA-256 `4cb06475ec1139ca69534638b67712ed5d525c72d2e364ab575edff32ade7bde`. Relative to paged review, five source files were added, eleven changed and none removed. Checked document links resolve, and eight post-processing operation kinds remain unchanged.

Root plus five workspace versions remain **1.145.0**. Selected package/lock, licence/notices and Docker/Compose/Nginx/environment fingerprints are unchanged. The finalized source ZIP remains SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. No tag, push, image publication or release repackaging occurred. Documentation refreshes are recorded separately from executable source observations.

## Ordinary development restored

Fresh native admission at **19:09:31 UTC** confirmed no Node process, listener on 8080/5173, owner, maintenance claim or restore barrier. The existing `npm.cmd run dev` command then rebuilt core and reached the coordinator's ordinary ready state. Terminal **71352** remains the supported control handle; stop with **`q` + Enter** in that terminal, not a forced process kill.

Native observation at **19:11:36 UTC** bound coordinator **16188**, API **11780** and frontend **15140** to their actual parent hierarchy/listeners and API owner `8c810719-e296-49aa-ba57-41fcce443293`. Maintenance/restore barriers were absent. Exactly one existing GET each to API `/health`, API `/api/auth/config` and frontend `/` returned **200**. No new review/catalog/observation/snapshot endpoint, browser workflow or replay was exercised.

Private `development-http.json`, `development-restored.json` and the updated `data/local-development/current.json` retain the actual observations. This restores ordinary local development; it establishes no functional acceptance for the new review features. All new runtime obligations below remain open.

## Final-window acceptance required

Exercise empty/shared/personal/changed-role access, original-owner isolation, namespace limits and unattributable/torn/symbolically linked prefixes; discovery pagination/revision changes, damaged/missing job labels and source-independent list visibility; same-job and cross-job dirty/pending navigation, new-browser adoption, classic drafts and locale/access changes.

Exercise fresh complete journal snapshot replay, nullable choices and lexical/custom values, full compilation/dispatch controls, BOM/newline/Unicode byte reproduction, exact browser length/hash/context binding across real CORS origins, large/resource/deadline/cancellation/shutdown behavior, corrupted/changed files, current-source mismatch and separate full-data preservation. No empirical judgments, survey rankings, browser/functional/recovery/container results or performance claims are supplied by compilation.
