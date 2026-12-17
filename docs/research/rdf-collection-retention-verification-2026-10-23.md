# Retained RDF collection verification

Later follow-up: [offline API data snapshots](../architecture/api-data-snapshots.md) now preserve and restore the complete selected local data directory, including this library. Their [separate verification](api-data-snapshots-verification-2026-10-23.md) does not extend the historical scope or counts of the collection increment recorded below.

Unreleased extension after finalized **1.145.0**, implemented across 2026-10-22/23. The [retained collection workflow](../architecture/retained-rdf-collections.md) adds one bounded installation library, curator receipts, explicit request reconciliation and complete-attempt finalization. The existing single-/multi-anchor portable formats, original nested packages and finalized source archive remain unchanged. This is technical verification of synthetic local workflows; the empirical study remains deferred.

## Core and functional API

The full core/repository suite passed **1,301 tests**, with no failures, skips or cancellations. Four new core cases cover strict canonical selection/preview/request/receipt round trips, duplicate/format/byte/semantic rejection, authenticated versus asserted identity, bounded history/attempt states and typed OpenAPI requests/receipt-pinned downloads. Existing package and collection checks remain included in that total.

The final isolated functional command passed **22 reported tests**: nine existing composition scenarios plus their parent, the existing personal-workbench scenario, nine new retention scenarios plus their parent, and a new personal collection scenario. This is twenty scenario bodies and two counted parent tests, not 22 independent feature areas. The command was:

```powershell
node --test --test-concurrency=1 --test-reporter=tap scripts/testRdfCollectionRetention.mjs scripts/testComposedRdf.mjs scripts/testLocalWorkbench.mjs
```

New coverage checks:

- Read-only authorized previews, rejected invalid/duplicate selections, stale preview pins and refused unsupported query fields.
- Concurrent identical HTTP submissions commit one record, preserve original member producers and reconcile the exact curator receipt. Conflicting same-ID intent is refused; stale/missing download pins fail.
- Both original portable formats remain inspectable. Removing original anchor directories leaves retained ZIPs, checked history and exact intent reuse available; creation under a new ID still requires original members.
- Corrupt stored ZIP bytes block detail/download and remain visible as damaged history. A clean API restart preserves the original receipt and exact ZIP bytes.
- A constructed complete partial attempt requires exact receipt/request pins and explicit confirmation. Finalization preserves the original receipt, and repeat finalization returns reuse. A constructed incomplete attempt remains incomplete and is never repaired. Unknown namespace entries refuse history, and twenty combined committed/partial entries refuse another creation without eviction.
- A synthetic separate audit failure leaves the committed collection readable, returns an unconfirmed audit outcome and does not reattribute or duplicate a reused record.
- Personal mode binds the server-authenticated curator, preserves the original authentication observation on exact retries and rejects a different principal reusing the same ID. An auditor lacks steward/admin access.

The new functional fixture constructs synthetic historical member files through the real composer and exact original retention format. It does not pretend those files are independently reviewed empirical data. Browser fixtures below instead create CSV jobs and model/relation/composition evidence through ordinary API actions. Existing functional regressions also cover current-model checks, twelve-source closure, queued composition retention, dependency planning, historical tamper rejection, offline CLI inspection, personal checkpoint isolation and conflicting edits.

Initial fixture runs exposed an invalid N-Triples shorthand and a real persistence bug: canonical JSON sorts object keys, while the initial strict round-trip guard compared insertion order. Fixtures now use full RDF type IRIs; selection/request comparisons use the existing canonical serializer. The successful API run follows those corrections. Restart and separate-audit-failure scenarios were added after the earlier nine-test pass and are included in the final 22-test run.

## Browser and presentation

The first five production-build Chromium cases passed. They cover the two original multi-anchor download/unknown-history cases and three new retained-library cases: real explicit retention with dirty-input closing protection and worker-checked download; a committed POST whose response is deliberately lost, followed by reload and read-only exact-ID reconciliation with **one POST total**; and failed/denied library reads that never imply an empty current history. The library remains usable with an empty loaded job list. Original package producers are independently checked after download.

Desktop and 390-pixel mobile screenshots were inspected. The final presentation labels curator identity as personal or asserted, distinguishes ZIP and receipt checksums, translates attempt states and separates download actions with wrapping gaps. The browser checks document width and retains desktop/mobile screenshots. A sixth scenario adds the shared selector's one-anchor path: two separately retained revisions use the original single-anchor format, keep both original producers and download through the same checked library.

A seventh scenario exercises complete-attempt presentation with a protocol fixture: the browser must show the original name, curator, rationale and hashes before finalization. Closing protection preserves unfinished input; confirmation is required, exact receipt/request pins accompany the action, an incorrect response cannot imply success, and another action needs renewed confirmation. The fixture presents an already committed actual collection as a complete partial; its second submission goes to the real API's existing-record reconciliation. The actual partial-directory rename is exercised separately by the functional tests. The final connected run passed **all seven Chromium cases**, unexpected/flaky/skipped zero, in approximately 93 seconds. Its HTML/JSON results and screenshots are under `browser-recovery/` in the evidence directory; the preceding successful six-case run remains under `browser-complete/`.

The simulated response loss deliberately occurs **after** the test proxy confirms the server commit. It verifies client uncertainty handling; it is not a power-loss or arbitrary network-failure guarantee. Complete/incomplete partial states are explicitly constructed in functional fixtures, rather than being attributed to a real disk interruption. Browser finalization controls use the protocol fixture described above, without pretending to simulate an actual interrupted disk write. Personal-account collection semantics are exercised in the API, not a complete new personal-login browser suite.

## Evidence, build and limits

Local evidence is under `data/verification-collection-retention-2026-10-22/`; the directory retains the implementation start date. `core-final.log` contains the 1,301-test suite and `api-final.log` the 22-test run. Earlier API fixture failures remain in `api-initial.log` and `api-followup.log`; `api-canonical-followup.log` is the earlier narrower successful run. `browser-initial.log` and `browser-final.log` record successful five-case iterations; `browser-complete.log` the six-case extension, and `browser-recovery.log` the final seven-case run. These are iterations of affected paths, not additional release-wide independent coverage.

The full four-workspace production build passed (`build-complete.log`), followed by the final frontend production build inside the seven-case browser run. All four workspace type checks passed after the final UI changes (`typecheck-recovery.log`). Release consistency passed (`release-check.log`), and the generated OpenAPI is byte-structure equivalent to the current compiled core specification. The source archive hash was reread and matches the unchanged value below. No new release archive was generated.

Generated OpenAPI describes all eight endpoints, strict typed payloads, original-format discriminators, explicit limits and receipt-pinned binary responses. The existing metadata/publication script includes the new functional test file. No dependency, npm alias, eighth queue kind or portal approval was added.

The tested host is Windows with Node 24.14.0 and Chromium. No fresh Docker, remote CI, Linux, alternate-browser, live CKAN/piveau, complete SHACL replay, maximum-size load benchmark, arbitrary filesystem replacement, hard power-loss or external backup/restore claim is made. The existing Vite main-chunk size warning remains. Hashes establish internal consistency; independently trusted signatures, original source/environment preservation and remote collection policy remain open.

## Local operation and release boundary

Before editing API/core output, the known development coordinator was stopped. Parent-channel shutdown drained its detached API/Vite children and released ownership; both owner and maintenance gate were absent. No stale-claim deletion, offline recovery or user-job cleanup was needed. The test APIs use separate temporary stores and do not open the maintainer's jobs or live connector accounts.

After checks, all development/test ports were free and both claims absent. One normal hidden root `npm run dev` session was restored, with logs referenced by `data/local-development/current.json` (root process 18628, started 2026-10-23 08:02:38 UTC). API 8080 reports healthy with ownership held and local authentication; frontend 5173 returns HTTP 200. No access key is needed in that default mode. The maintenance gate remains absent. A read-only check confirms the new library route and an empty ordinary collection store, without inserting test collections. The observation is retained in `local-restoration.json` in the evidence directory. Existing user datasets were preserved, without review decisions, retries or cleanup performed on their behalf.

The finalized archive is `data/releases/1.145.0/sodpub-1.145.0-source.zip`, expected SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`. This work remains Unreleased; no replacement archive, release tag or public publication is created.
