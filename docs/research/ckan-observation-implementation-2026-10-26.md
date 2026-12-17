# CKAN state observation implementation — 26 October 2026

Status: **Unreleased programming; runtime verification deferred.** This increment advances the portal handoff by separating current remote observations from retained publisher command outcomes. It does not conduct the scientific survey or calculate rankings. Functional/browser/provider/recovery verification remains scheduled for 23–30 November under the maintainer's delivery direction.

The live ordinary development session 34235 was inspected. Its output showed an earlier clean guarded API reload; the coordinator itself remained live. It was then stopped with `q`, exit 0, both children stopped and ownership released before executable source edits. Eighteen selected pre-change files and the stop observation are retained under `data/implementation-ckan-observation-2026-10-26/`. No forced kill, data claim removal, maintenance recovery or new API probe was needed.

## Implementation

The [workbench/operator guide](../architecture/ckan-state-observation.md) describes one manually loaded CKAN observation and an optional independently reported public CSV check. The source captures saved metadata and six original local resource hashes under the existing source lock, then releases that lock before one configured read-only `package_show` GET. It compares stable job/organization bindings, 24 owned fields and exact resource-path/ID associations; it never treats CKAN size/hash declarations as byte verification.

An explicitly selected public CSV read requires a complete local snapshot, matched package/organization, unique CSV resource and operator-permitted origin. It sends no CKAN credentials, follows no redirect and hashes the complete bounded retrieved body. Separate scopes retain not-configured/denied/not-found/unavailable/invalid API states, missing/ambiguous resources, unavailable local comparisons and matching/different/unavailable public bytes. Malformed origin policy preserves metadata inspection but permits no file reads.

Pure shared contracts, complete browser shape/job/request/content-hash fences, bilingual explanations, explicit cancellation/close/JSON controls, generated OpenAPI and an optional origin configuration overlay connect the path. The same internal public byte reader is reused by the earlier approved-CSV hosting source without merging its PUT and public-read outcomes. Neither observation writes publisher records, approves metadata, retries publication or acknowledges historical uncertainty.

Source review checks fixed request counts, input/response/stream/admission limits, source locks, public-origin authorization, absent credential forwarding and read-only state boundaries. This is source evidence, not an observed API/provider/browser result. The actual new reader, comparer, shared guards/client, URL policy and public GET functions were not invoked by the agent, including through fixtures.

## Verification evidence

Actual completed commands and artifact observations are retained privately beside the selected pre-change files:

- `npm run build`: exit 0 across core/API/worker/frontend/monitor, including all four build-record generations. The existing large frontend chunk warning remains.
- `npm run check`: exit 0 for all five workspaces, including the existing monitor JavaScript syntax check.
- Existing compiled OpenAPI export: exit 0. The new route references `CkanObservation`, declares optional `verifyCsv=false`, HTTP 429 and complete source/resource schemas. No inspected local schema reference is missing.
- Static observation: **34 selected file fingerprints**, five new compiled core/API modules and **3,111 distinct source/output files** checked against all four generated inventories. No actual selected source/output mismatch; source/output/identity digests are internally consistent and share one selected source.
- Common selected source: **1,005 files / 12,973,753 bytes**, SHA-256 `ce16c2f36d6674f6774b2595c6385d0acb2e38d9b8ba286746bd588a1d603e54`. Outputs: API 2,052 files / 12,035,932 bytes; worker 1,500 / 7,895,145; frontend 33 / 2,015,859; monitor 20 / 76,361. These describe bounded selected build files, not installed dependencies, image contents or loaded-code identity.
- The actual built frontend includes the CKAN status URL, panel marker, German heading and separate CSV result text. Both new language sets have the same **97 keys**; inspected local guide targets exist. No browser rendering/navigation claim follows.
- Root package/lock, original Compose, all four Dockerfiles and the earlier distribution override are unchanged. The extra CKAN origin override is new configuration only. All six package versions remain 1.145.0. The immutable finalized ZIP retains SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`.

The private static recorder imports only Node filesystem/path/crypto utilities. It does not import or invoke any new product reader, comparer, validator, origin-policy function, public GET, client or fixture. The observations cannot establish actual provider compatibility, network authorization, byte equality, browser behavior or interruption outcomes.

Normal development restoration is separate and limited to the authorized coordinator plus the three legacy startup GETs. Whole-tool completion, live portal interoperability and final verification are not claimed. Exact offline recomputation of a future comparison still requires its actual preserved local and remote inputs; the transient hash/summary report cannot reconstruct missing source values.

The ordinary `npm run dev` coordinator reported Ready and performed one observed clean guarded initial API reload, with ownership release before replacement. The actual subsequent API/frontend direct-child, listener and owner binding is retained privately in `development-running.json` and the current development control record. `/health`, `/api/auth/config` and frontend `/` each returned HTTP 200. No new CKAN observation, source/comparison/guard/client/origin-policy/public-read function or fixture was called by the agent. This is ordinary startup evidence only.
