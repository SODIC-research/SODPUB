# Source-bound job uploads: implementation record, 31 October 2026

Status: **Unreleased source implementation; functional/API/browser/recovery/container checks deferred.** This follows the [root workspace increment](job-workspace-implementation-2026-10-31.md). The [protocol and limits](../architecture/bound-job-uploads.md) define the actual claim; the immutable 1.145.0 source release is not repackaged.

## Connected implementation

- Shared strict request/observation DTO guards and semantic request pin preserve original CSV hashes/length, filename, metadata and delimiter.
- New bounded multipart POST and pinned read-only GET connect authentication, owned data storage and the existing initial executor. Exact request controls, original verified actor and implementation/engine/auto-approval policy are retained outside scientific output.
- Immutable preparation/source/dispatch records distinguish complete source intake, a returned enqueue call, a matching durable intent and unknown effects. A persisted dispatch marker prevents a second initial enqueue for this request. Explicit pre-dispatch continuation rechecks only permitted complete preparation remnants; damaged files are not overwritten.
- Browser pending requests survive ordinary reload through per-ID localStorage entries, account/API scoping and checked source-bound selection. Bilingual UI supports read-only inspection, explicit original-input restoration, private JSON export, local-note removal and guarded selection of a confirmed existing job. No automatic POST replay or legacy fallback.
- The API endpoint contract and generated OpenAPI describe both new routes and exact multipart/observation schemas. Legacy `/api/jobs`, execution/review semantics, publication gates, packages, dependencies, root aliases, CI, Docker configuration, licence and version remain unchanged.

## Work admission and allowed observations

The prior normal development session ended through supported `q` with exit 0. Native observations at **10:28:10 UTC** and **10:46:35 UTC** confirmed no Node processes, no listeners on 8080/5173 and no API owner/maintenance claims before continued source edits. There was no force kill, manual claim removal or ownership recovery. Source backups and raw build/check observations are retained privately under `data/implementation-bound-uploads-2026-10-31/`.

An initial frontend type check rejected a generic WebCrypto byte-view type. The buffer type was narrowed to the actual ArrayBuffer-backed bytes. Source review also guarded overlapping local reads, strict enum value types and immediate handling of independent inventory-reconciliation failure. New product guards/readers/controllers/hooks/routes were not invoked as verification.

Build, workspace type checking, the existing OpenAPI exporter and builtin-only file/schema inspection are the allowed checks for this increment. Their actual exit codes, build/source/output identities and immutable-release digest are recorded in the private evidence directory; final observations are appended after those commands finish. These observations do not establish runtime behavior or whole-tool completion.

## Compilation and raw file observations

The final complete build finished with exit **0** at **10:55:47 UTC**; all five workspace type checks finished with exit **0** at **10:56:41 UTC**. The existing OpenAPI exporter finished with exit **0** at **10:53:35 UTC**. Later source refinements affected only the frontend; the API/core output used by this exporter is unchanged in the final build. Vite retains its large-chunk advisory; no measured performance or browser acceptance follows from compilation.

Builtin-only file/crypto/schema observation at **10:57:10 UTC** checked **3,528 actual source/output files**, **45 selected fingerprints** and **11 compiled non-frontend modules**. The four component identities, source/output inventory hashes and byte/file totals agreed with actual bytes, with no mismatches. Common source: **1,139 files / 14,175,394 bytes**, SHA-256 `6615424fb794c52eb459c617097bd2f1501b1541f2ab07deecde37f61a9f91dd`. Relative to the preceding workspace increment, seven source files were added, eleven changed and none removed. Documentation fingerprint refreshes after this observation do not alter the recorded executable source.

Generated OpenAPI adds **one path with GET and POST**, six upload schemas and no removed path or unresolved local schema reference. The eight existing post-processing operation kinds remain unchanged. Checked document links resolve. Root plus five workspace versions remain **1.145.0**; dependency lock, package scripts, licences/notices and selected Docker/Compose/Nginx/environment inputs remain unchanged, including `infra/docker/frontend.conf`.

The finalized 1.145.0 source ZIP remains byte-identical: SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. No release, tag or remote publication was created. These observations cover compilation and selected static consistency, not the new endpoint semantics, browser behavior, execution delivery or whole-tool readiness.

## Deferred acceptance

During 23–30 November, verify normal and interrupted uploads, exact reuse across browser/API restart, refusal of changed source/metadata/account/policy, concurrency, missing/partial/corrupted controls, source boundaries, lost replies, original lexicals, disconnect/shutdown and parser/controller limits. Exercise the actual local executor, configured Zeebe path, owned Docker data volume and offline snapshot restoration. Confirm historical admission is distinguished from current availability, HTTP delivery, worker progress and processing success.

No new tests, benchmarks, empirical observations or survey rankings were run or manufactured. This implements a previously explicit fixed-ID admission gap; large-scope inventory/review usability and final CSV-to-portal acceptance remain open.

## Resumption and ordinary development restoration, 4 November 2026

After the interruption, native observation at **16:46:35 UTC** confirmed no Node process, no listener on 8080/5173 and no retained owner/maintenance claim. The prior development descriptor referred to the already stopped October session and was not used to start a duplicate process. Selected file comparisons found only the expected final documentation edit; the implementation, generated specification and selected deployment inputs still matched their retained fingerprints.

Normal `npm.cmd run dev` rebuilt core and started the existing coordinated API/Vite environment. Its startup output also showed a clean coordinated API drain/release/reload; the trigger was not established, and no manual claim removal, force kill or recovery was used. Raw filesystem/crypto observation at **16:48:12 UTC** matched all **3,528 files** named by the retained source/output inventories. This checks their actual bytes; it does not assert an independent enumeration of files outside those inventories or exercise new upload behavior.

At **16:48:56 UTC**, exactly one GET each to the existing API `/health`, public `/api/auth/config` and frontend `/` returned **200**. No new upload route, source inspection or workflow was invoked. Native observation then bound both listeners to the actual coordinator/children and current API owner. The local development descriptor was refreshed at **16:49:16 UTC**, including the live terminal's supported `q` control. Private resumption, file-comparison, HTTP and restoration records are retained alongside the original October evidence.

These are ordinary development-restoration observations. New functional, browser, interruption, resource-bound, snapshot and Docker acceptance remains deferred to 23–30 November; the whole technical objective is still open.
