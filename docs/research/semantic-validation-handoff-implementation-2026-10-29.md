# Combined semantic validation handoff, 29 October 2026

Unreleased source implementation extending the [semantic publication handoff](../architecture/semantic-publication-handoff.md#retained-local-shacl-findings-version-2). This is not functional, API, browser, worker, Docker or empirical verification. The maintainer prioritizes programming until 22 November, with tests and independent SODPUB-versus-other-tools survey ranking work scheduled for **23–30 November 2026**.

## Connected technical change

The optional manual semantic observation now binds source/model status, current/retained RDF and original local SHACL assessments in the same response. Exact original export evidence/Turtle identities and separate profile-record bindings prevent a historical finding from being mistaken for an approved current model or a preferred validation policy. All outcomes remain separate; completed attempts bound to current exports are counted regardless of outcome, not as conforming datasets.

The new pure core contract/guard validates complete counts, damaged/unavailable states and joins to the independently checked export inventory. A new API collector reuses the full original assessment reader under the caller's source lock. Optional read options reserve file payload bytes including size-plus-one probes, even on later check/parse failure; one 128 MiB budget spans current/fallback paths. The existing RDF history supplies an internal original-evidence callback without changing its public response or rerunning an export. No new API route or persisted job report is introduced.

Version **`sodpub-semantic-workflow-2`**, generated schema and the existing guarded bilingual panel expose profile/attempt/outcome counts, per-attempt originals and explicit unavailable inventory. Existing content hashes/downloads, authorization, pending-work barriers, ordered source/target locks, cancellation, 64 KiB response and two-reader/one-source admission remain connected. Profile inspection checks stored syntax/integrity, but the SHACL engine is not run by this read. The displayed findings are not independently revalidated semantic results.

## Process and evidence discipline

Ordinary development session **17140** was live when polled, then stopped through supported `q`; its actual exit was zero with acknowledged API/frontend shutdown and ownership release. A fresh native observation confirmed no Node processes, listeners on 8080/5173 or owner/maintenance markers in the actual **`services/api/data`** before source edits. No force-kill, claim deletion/recovery or restart-policy workaround was used.

Private before-copies and compiler/static/restoration observations are retained under `data/implementation-semantic-validation-handoff-2026-10-29/`. Initial builds taken while source integration was still changing are not substituted for a final frozen build. Only compilation/type/syntax, the existing OpenAPI exporter and private built-in filesystem/crypto/schema observations are permitted. No new collector, guard, store reader, engine, API route, browser flow, example or native/Docker operation is invoked as verification.

## Deferred evidence

Final-window verification must cover original record joins and changed raw evidence with identical RDF, missing/damaged profile/export siblings, complete self-contained historical attempts, multiple conflicting outcomes, no-data-focus/result limits, incomplete/failed/damaged attempts, exact counters and current-export binding, exhausted read budget with no partial-success prefix, shared fallback reservations, cancellation, pending/cooperating writer races, denied access, browser source/account changes, JSON integrity/navigation and complete Node/Docker operation. It must establish actual behavior rather than inferring correctness from successful compilation or schema shape.

The delivery objective remains the full reproducible Node/Docker tool for real portal use and the dissertation/papers. This increment does not settle software upgrades/migrations, arbitrary composition-domain profiles, portal acceptance, independent semantic effectiveness, externally anchored retention or the final verification inventory. Version 1.145.0 and its immutable original source archive are not replaced by this Unreleased implementation.

## Final compiler and static observations

The final integration source was frozen before the following checks. Intermediate compilation is retained separately and is not treated as the final source observation.

| Observation | Actual result, 29 October 2026 UTC |
|---|---|
| Full `npm.cmd run build` | Exit 0 at **10:10:31.8342931Z**, all five workspaces and four local build identities |
| `npm.cmd run check` | Exit 0 at **10:11:10.9745258Z**, workspace type/syntax checks |
| Existing OpenAPI exporter | Exit 0 at **10:10:37.8425596Z** |
| Private source/output/schema observation | 39 selected fingerprints, 10 emitted module fingerprints and **3,352 distinct actual source/output paths** checked; no manifest byte/hash mismatches |
| Generated API | No added/removed paths, current response version `sodpub-semantic-workflow-2`, new validation reference and original export-evidence hash field, no missing schema references |
| Locale/local links | **79** matching German/English keys each, no duplicates or missing linked local files |

The existing Vite warning for chunks above 500 kB remains. It does not contradict compiler success and is not evidence of browser performance or functional behavior. No new collector, reader option, guard or endpoint was invoked as verification.

All four builds share source SHA-256 **d83722f89c312a37fb6d2e20a04fb8ce43c70ddb731e79c1aa14ed4c283f6609**, **1,080 files / 13,643,811 bytes**. Their actual output inventories are:

| Component | Files | Bytes |
|---|---:|---:|
| API | 2,217 | 13,218,475 |
| Worker | 1,569 | 8,367,332 |
| Frontend | 34 | 2,158,180 |
| Monitor | 20 | 76,361 |

The source delta from the preceding instance-SHACL increment has two new modules, ten changed integration modules and no removed source files. Selected root package/lock and Compose/Docker/Nginx/environment fingerprints remain unchanged; all six package versions remain **1.145.0**. The immutable archive still hashes to **0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8**. These are bounded byte/schema observations, not compatibility or runtime verification.

## Ordinary development restoration

Native inspection at **10:12:39.3159888Z** again found no Node processes, listeners on 8080/5173 or owner/maintenance markers in `services/api/data`. Normal `npm.cmd run dev` was then restored through actual interactive session **42727**. The coordinator is **25472**, API **2200**, frontend **9516**, owner **802e25b2-007b-4504-b265-d85f4c6405f9**; actual parent/listener/owner relationships were recorded at **10:14:15.8168399Z** in the private restoration record and `data/local-development/current.json`.

Exactly three legacy GETs returned 200: `/health` at **10:14:12.2675744Z**, `/api/auth/config` at **10:14:12.2964803Z** and frontend `/` at **10:14:14.3899662Z**. No semantic workflow, profile or assessment endpoint was requested and no browser interaction occurred. This establishes ordinary development startup only. Future executable API/core edits or core builds must first poll this actual control session, stop it with supported `q` and confirm real terminal exit/native ownership release. A state file or old ready message does not establish process termination or current availability.
