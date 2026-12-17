# Named portal monitoring implementation — 27 October 2026

Scope: Unreleased source implementation of separate configuration-bound availability observations for operator-defined CKAN/piveau profiles. See [operation and limits](../architecture/named-portal-monitoring.md). Finalized version 1.145.0 and its original source archive remain unchanged.

The ordinary development coordinator (PTY 75982) was first polled, then sent its supported `q` command. It exited with code 0 after acknowledging API/frontend stop and ownership release. The actual API owner file was absent before source edits. No process kill, claim removal, recovery command or live executable-source edit was used. Selected original files and the shutdown observation were retained privately under `data/implementation-portal-monitor-2026-10-27/`.

Implemented: explicit disabled-by-default API opt-in; shared DTO/identity/content guards; separate monotonic original-profile registry; bounded strict incident history without reset; catalog-aware named-only probes and configuration retirement; bounded concurrency/body/deadline and actual request settlement; default-monitor-compatible optional extensions; read-only latest observation and authorized explicit cycle routes; German/English dashboard cards, older configuration incidents, timestamps, role/context/cancellation safeguards and checked JSON download; generated API schemas, profile Compose opt-in and operator documentation.

No new monitor, catalog accessor, reader, resolver, check, guard, provider transport, fixture, browser or container path was invoked as a test. Static source review is implementation reasoning rather than an observed functional outcome. The first workspace type check reported a missing union-property narrowing for optional persisted `lastSavedAt`; the source now narrows it explicitly. Original diagnostic logs are preserved.

Final build, type/specification/static inventory results and any subsequent ordinary development restoration are recorded below only after their actual completion. New runtime/API/browser/provider/recovery behavior remains unexecuted; final verification is scheduled for **23–30 November 2026**. Survey rankings compare SODPUB with other tools and are not service availability scores.

## Deferred verification cases

| Boundary | Later direct evidence required |
|---|---|
| Disabled vs enabled | No named reads/files/requests when disabled; explicit Node/Compose environment opt-in; all named profiles and no legacy duplicates when enabled |
| Provider semantics | Exact methods/paths/headers; CKAN no credential; piveau key restricted to original configured target; redirects, content types, JSON shape, access denial/missing/5xx; no raw body/error leaks |
| Transport lifetime | Four actual in-flight readers maximum, four-second abort request and actual settlement, bounded JSON chunks, slow body/cancellation, no overlapping timeout leftovers; coordinated shutdown waits actual requests |
| Configuration and incidents | Same version's two failures/open incident/success recovery, changed label/address/catalogue or reused profile ID, removed/reintroduced exact version, missing key, secret rotation under same reference, no healthy replacement clearing old incident |
| Persistence and capacity | Atomic registry-before-history ordering under interruption; original snapshots on restart; full registry count/byte limit rejecting the complete new batch; missing registry with existing history; malformed/unreadable/symlink/hardlink/unknown-message history preserved and blocked; write failure never retried by GET |
| API and scheduling | Auditor read vs operator/steward/admin check, query/body rejection, concurrent/manual/background join and five-second gap, capture/read/response timestamp distinctions, corrected catalog vs blocked storage, caller disconnect and ownership drain |
| Browser | Both languages and roles, source/context invalidation, checked report/descriptor integrity and size cap, stale/unconfirmed/retired incidents, manual vs GET refresh, close/polling/cancellation, keyboard access and exact JSON download |

This is a future verification list, not a report of successful observations or a new fixture/harness.

## Completed build and static observations

- Full root build completed at `2026-10-27T13:01:26.0527327Z`, exit 0; workspace type/syntax check at `13:03:24.2384817Z`, exit 0; existing generated OpenAPI export at `13:02:54.0794182Z`, exit 0. Vite retained its existing large-chunk warning. The earlier successful build and first type diagnostic remain separately recorded; the final build includes the stricter named-history checks and final wording correction.
- The private static recorder read original source/output/schema files with filesystem/crypto and parsed only the translation source with the installed TypeScript AST library. It did not import or execute product modules, guards, readers, comparers or fixtures. It recorded 39 selected file fingerprints and four new emitted modules. It hashed **3,148 distinct actual source/output files** against the four complete manifests: no byte/hash mismatches, consistent manifest identities/group digests and one common selected source. Manifest copies and the frontend summary were retained privately before any later build can replace mutable records.
- Selected source: **1,018 files / 13,098,202 bytes**, SHA-256 **`da3274d798be85f41c0da04475d154f9f2b27fcf09950b0327e9bce5a05a20ed`**. Output counts: API **2,076 / 12,202,153 bytes**, worker **1,512 / 7,962,963 bytes**, frontend **33 / 2,064,517 bytes**, independent monitor **20 / 76,361 bytes**. These counts describe selected build inventories, not all repository files or a measured running-container identity.
- Both generated named-monitor routes point to `PortalStatusObservation`; optional POST JSON permits no fields. The complete generated specification has no missing local schema references. Both translation trees contain the same 39 leaf keys. All four expected route/heading/version markers occur in actual emitted frontend JavaScript. Inspected new guide/research/delivery links have no missing local file targets.
- Package/lock, original Compose, all four Dockerfiles and the earlier distribution/CKAN-origin overlays match the previous retained fingerprints. The portal-profile overlay intentionally gains the opt-in flag. All six package versions remain **1.145.0**. Finalized source ZIP SHA remains **`0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8`**; it was neither regenerated nor published.

This evidence establishes compilation, emitted-byte correspondence and the stated static scope. It establishes no new named-monitor runtime, provider availability, request cleanup, persistence recovery, role enforcement, browser rendering or actual container behavior.

## Ordinary development restoration

Before startup, the fresh native process/port observation at `2026-10-27T13:04:13.0586678Z` showed no Node process, no 8080/5173 listener, no API/root owner claim and no named monitoring identity/history files. The opt-in flag was not enabled in the process environment; no root/API dotenv file was present. No ownership recovery was needed.

The normal `npm run dev` was started in coordinated PTY **40676** and reported ready. At `2026-10-27T13:05:45.3442274Z`, native process/port/claim observation bound coordinator **19792**, API **15828**, frontend **19848** and API owner **`aa0ec499-b964-48a9-a92f-ff3d34c881a5`**. Exactly three legacy GETs—`/health`, `/api/auth/config` and frontend `/`—returned HTTP 200. The new monitoring endpoints were not requested; named identity/history files remained absent and the new monitor stayed disabled. The current coordinated session/clean `q` stop instructions were recorded in `data/local-development/current.json` and the private increment evidence. These process IDs are a point-in-time restoration observation, not a future live-owner check.

The normal core rebuild during dev startup is followed by one final static inventory re-observation. No executable source was edited after startup. Ordinary startup availability is not functional verification of any new named-profile monitoring path. All deferred cases above remain open; no overall tool completion or survey result is claimed.
