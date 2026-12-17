# Paged job discovery: implementation record, 4 November 2026

Status: **Unreleased source implementation; new API/browser/resource/recovery/container behavior unexecuted.** This follows [bound upload admission](bound-job-uploads-implementation-2026-10-31.md). The [architecture and actual limits](../architecture/paged-job-inventory.md) distinguish cached discovery, fresh current-job reads and complete optional global selections. The final 1.145.0 release remains immutable.

## Source changes

- Shared strict indexed-row/page/query DTOs, explicit unreadable candidate states, original creation ordering and revision-bound selection/cursors.
- Read-only bounded API discovery with one complete three-minute in-memory index, sequential manifest observations, whole-discovery budgets/capacity barriers, namespace reobservation and two active catalog/current-job readers. A separate fixed-path current-manifest GET avoids dependence on cached/page membership or legacy unbounded reads.
- Root search/status/page controls, honest index timestamps/counts, explicit changed-index restart and independent current selected-job polling. Full current manifests are read before opening jobs; old selection survives failure and unsaved-input guards apply on selection.
- Complete optional paged label discovery preserves global draft/workflow and multi-anchor collection scope. Dashboard/draft navigation awaits actual current-job selection; late notifications are context/lifetime guarded. Confirmed upload/review responses retain their separate acknowledgement semantics.
- Endpoint contract/OpenAPI, root README, changelog, implementation status and delivery plan describe the new scope. No dependency, workspace, root alias, version, licence, container policy or scientific/publication rule was added or changed.

## Work admission and verification scope

The actual prior development terminal **59268** was stopped by supported `q` control with exit **0**. Native observation at **16:56:35 UTC** confirmed no Node processes, no listeners on 8080/5173 and no API owner/maintenance claims before API/core edits. Private originals and raw observations are retained in `data/implementation-job-catalog-2026-11-04/`. No force kill, manual claim removal or ownership recovery was used.

Initial type/build checks exposed one already-typed guard narrowing and remaining root/global consumers of the removed all-jobs array. These were corrected; global workflows were connected to a complete independently bounded label discovery rather than a single page. Async dashboard/draft navigation received matching contracts and lifetime/context guards. The final build/type/spec/file observations are recorded after actual completion; compiler success is not execution of any new reader, guard, controller, hook or workflow.

No new endpoint, catalog constructor/guard, client reader, cursor example, browser harness, source/recovery CLI, Docker exercise, scientific observation or survey ranking is invoked as verification. Allowed checks are existing compilation/type/syntax commands, the existing OpenAPI exporter and builtin-only source/output/config/schema inspection. Any ordinary development restoration uses only the established three existing GETs and does not verify the new workflow.

## Completed compilation and static observations

| Existing command | Observed UTC completion | Exit |
|---|---|---|
| `npm.cmd run build` | 4 November 2026, 17:21:26 | 0 |
| `npm.cmd run check` | 4 November 2026, 17:23:25 | 0 |
| `node services/api/dist/exportOpenApiSpec.js docs/api/openapi.json` | 4 November 2026, 17:18:30 | 0 |

The export precedes the final frontend-only wording/dirty-guard refinement; the API/core output used by it remained identical in the final full build. Vite retains the existing large-chunk advisory. No measured performance or runtime acceptance follows from compilation.

Builtin-only filesystem/crypto/schema observation at **17:23:27 UTC** checked **3,546 actual files**, **51 selected fingerprints** and **8 compiled non-frontend changed/added modules**. All four component identities, source/output hashes and byte/file totals agreed with actual bytes, with no mismatches. Common source: **1,148 files / 14,225,143 bytes**, SHA-256 `84010742909f4b353d5115eb830a34e7b01ae0d2aa5729eedccb758886f7a24c`. Compared with bound uploads, nine source files were added, thirteen changed and none removed.

Generated OpenAPI adds **two GET paths and five schemas**, with no removed path or unresolved local schema reference. Checked document links resolve. The eight post-processing kinds remain unchanged. Root and all five workspace versions remain **1.145.0**. Selected package/lock, licence/notices and Docker/Compose/Nginx/environment inputs remain unchanged.

The finalized source ZIP still has SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. No release, tag, push, image publication or repackaging was performed. Documentation refreshes after observation do not change the executable source recorded above.

## Deferred acceptance

During 23–30 November, exercise real index growth and ordering, complete full-name search, query/status/cursor pinning, stale index/namespace handling, complete error rows, budget/capacity/unsafe-path failures, shared discovery cancellation and read limits. Verify off-page selected-job polling, unreadable current manifests, saved-ID/quick-ID navigation, upload/review/list-failure independence, async unsaved-input/account transitions and complete global draft/collection selection without losing anchors. Test actual Node and owned Docker persistence/stop/restart; large review-input usability and end-to-end portal acceptance remain separate required scopes.

## Ordinary development restoration

Native observation at **17:25:06 UTC** confirmed no Node process, no listener on 8080/5173 and no owner/maintenance claim before starting the existing `npm.cmd run dev`. Its supported coordinator reported API/Vite readiness. At **17:26:49 UTC**, exactly one GET each to existing `/health`, `/api/auth/config` and frontend `/` returned **200**. No new catalog, current-job, global-choice or navigation endpoint was invoked as verification.

Native process/listener/owner observations bound the actual API and frontend to their coordinator, and the local development descriptor was refreshed at **17:26:53 UTC** with the live terminal's supported `q` control. No force kill, claim deletion, ownership recovery, container start or portal transfer was used. Private HTTP/restoration records accompany the source/build evidence. These observations establish ordinary local reachability; they do not establish the deferred new behavior or whole-tool completion.
