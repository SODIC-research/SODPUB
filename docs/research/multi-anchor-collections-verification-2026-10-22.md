# Multi-anchor RDF collection verification

Local Unreleased extension after finalized version 1.145.0, checked on 2026-10-22. The [workflow and format](../architecture/rdf-multi-anchor-collections.md) connect independent retained compositions through a new bounded container, steward/admin download endpoint, workbench selection and the existing offline inspector/CLI. No dependency, npm script, queue kind, retained collection store or publication gate was added.

## Core and functional checks

The full core/repository suite passed **1,297 tests** with no failures or skips. This includes the two new multi-anchor core cases and the existing single-anchor/package/OpenAPI cases. A final targeted run passed all ten RDF collection/OpenAPI tests after adding the eight-distinct-anchor boundary and updating the generated API description. These ten are included coverage, not ten additional independent scenarios.

Core checks cover deterministic anchor/revision ordering, exact unchanged nested bytes, complete independent pins and original receipt evidence. Reject duplicate job/revision pairs, one-anchor selections, malformed/unknown fields, inconsistent job lists, wrong anchors, substituted receipt pins, unsafe paths, tampered/truncated/trailing ZIP bytes and incorrect independent hashes. Both eight-member and eight-distinct-anchor boundaries are exercised. Legacy single-anchor creation/inspection remains separate; the common portable reader accepts either explicit format.

The isolated functional API run reports **10 successful tests: nine scenarios plus their parent test**. Its new multi-anchor scenario checks authorization, confirmation, invalid/duplicate selections, stale receipts, exact member package hashes, original producers, deterministic reordered requests, response headers and offline CLI success/failure with independent hashes. Existing cases also verify that historical collection bytes survive current source changes, while damaging one selected retained member blocks the entire response. The run retains earlier dependency, queue, single-package/single-anchor and twelve-source closure coverage.

## Browser checks

Ten targeted production-build Chromium scenarios cover:

- Two new multi-anchor cases: create two real synthetic CSV/model/composition histories, choose original revisions under different anchors, confirm a worker-checked download and inspect both original contexts locally. Verify unchanged selected job, cleared confirmation, no upload during local inspection, original producer display and rejected independent ZIP checksum. A separate case rejects a wrong-job history, preserves its unknown state, clears successful results/selection after denied access and prevents a cancelled read from returning late.
- Four existing composition/package cases, including queued retention, closure planning, legacy single-anchor collection download/inspection and malformed local input refusal.
- Four existing compact-access, selected-job, sticky-sidebar, service-navigation and mobile-layout cases.

The final run passed **all ten cases**, expected 10, unexpected 0, flaky 0 and skipped 0, in approximately 130 seconds. Its outputs are under `data/verification-multi-anchor-2026-10-22/visual-final/`. Earlier iterations remain under `browser/`, `follow-up/`, `mobile-diagnostic/` and `final/`. The browser fixture initially lacked required reviewed relationship context; it now builds that context through ordinary API review. The mobile check also exposed the local inspector's native file input extending beyond its panel; its width, panel padding, checkbox layout and shared action classes were corrected. Desktop and mobile screenshots were visually inspected, including `multi-anchor-desktop.png` and `multi-anchor-inspection-mobile.png`.

## Build, evidence and limits

The full four-workspace production build, all four workspace type checks and release consistency check passed. Vite 6.4.5 built 218 modules. Its existing large-chunk warning remains; this is not a performance or size-ceiling load benchmark. Generated OpenAPI includes the new endpoint, request/manifest/inspection schemas and explicit response version header. Source version remains 1.145.0 with this work marked Unreleased.

Other retained local evidence is under `data/verification-multi-anchor-2026-10-22/`: `core-suite.log`, `api-functional.log`, `full-build.log`, the subsequent `frontend-build-final.log` and `api/synthetic-multi-anchor.zip` with its inspection JSON. Browser counts include repeated affected paths, not ten additional release-wide checks. Actual API cases use synthetic datasets and asserted identities; personal credential lifecycle, concurrent filesystem replacement, complete account-role combinations, all size ceilings, forced interruption, live portals and empirical effectiveness were not established.

No full Docker, SHACL replay, live portal or cross-browser suite was repeated. Individual collection members are independently pinned historical contexts; there is no combined graph validation or current-source claim. Retained collection lifecycle, signatures and source/environment preservation remain open.

The finalized source archive remains unchanged: `data/releases/1.145.0/sodpub-1.145.0-source.zip`, SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. No tag, replacement release or publication was made.

## Local development restoration

The Windows development watcher terminated the serving API while API/core source was being updated. A replacement initially failed on a not-yet-compiled core export and then correctly refused the remaining owner claim. The original owner PID was absent. The verified managed development process tree was stopped, and process inspection found no remaining API or maintenance command for this installation. Recovery used the existing offline CLI with the exact inspection revision and retained receipt `e133e872-89c6-4af8-8b33-c2dd8f9962ee` (SHA-256 `d34b2f8f2f207934bcfd7d540789126741991c9b13a238a7611abf9b7cf25dda`). Inspection then confirmed both owner and maintenance gate absent before starting one normal development environment.

API 8080 subsequently reported healthy in local authentication mode and frontend 5173 returned HTTP 200. No dataset directory was deleted and ownership is not bypassed. The [Windows watcher boundary](../architecture/api-data-ownership.md#development-watchers-on-windows) remains a separate open technical task; this controlled restoration is not a verified automatic reload solution.
