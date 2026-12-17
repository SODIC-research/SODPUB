# Paged job discovery and independent current-job reads

**Unreleased after 1.145.0; runtime, browser, resource and Docker checks deferred.** This replaces normal root-list dependence on one complete `/api/jobs` array. It extends the [job workspace](job-workspace.md) and [fixed-ID uploads](bound-job-uploads.md), preserving the complete original review-input requirement and existing execution/publication gates.

## Normal workbench

The main job overview reads 50 indexed summaries per page, searches complete indexed titles, original filenames and IDs, and filters processing state or unavailable entries. Ordering uses original manifest `createdAt` descending, then job ID ascending. It displays the index time, matching/total candidate counts and the count of unreadable entries. Long displayed labels are shortened; neither these labels nor catalog membership initializes publication metadata, review decisions or a scientific model.

Page navigation is read-only. A cursor binds the exact search/status/page-size selection, offset and complete index revision. Changed namespace/index returns a conflict rather than silently continuing another inventory. The client preserves an honestly unconfirmed last page and offers an explicit restart. Query/page changes clear old rows; same-page read failure preserves last-known rows. Catalog polling starts eight seconds after settlement, uses one active request plus a coalesced successor, and stops automatic polling on a changed-index conflict until explicit navigation/restart.

Selecting a row, a saved job ID, a direct-ID form, a global draft/workflow destination or a dashboard observation reads the **complete current manifest** before changing the workspace. The previous selection remains if that read fails. Unsaved-input checks apply when the loaded job is selected; dashboard/draft navigation reports completion only after the asynchronous read/selection. Access/lifetime guards suppress obsolete callbacks.

The selected job has its own serialized, contextual eight-second-after-settlement read loop, independent of catalog filter/page/index age. Current status and availability therefore remain observable when the job is outside the displayed page. Last-known selected state is retained with its read time and an unavailable warning on failure; absence from a page never means that the job is missing. Confirmed upload/review responses still enter the workspace directly and survive later catalog reconciliation failure.

## Global tools retain their complete selection scope

The global draft/workflow overview and multi-anchor RDF collection selector previously consumed the root's complete list. They must not receive only the current 50-row page. While these optional tools are open, a separate client explicitly reads every page of one revision-bound `all` index, with no partial success. Available labels/IDs are supplied only after the entire candidate set and unavailable count reconcile. The UI displays the index time and unreadable count and permits explicit refresh/close even after failure.

This optional discovery is bounded to 20,000 candidates, 64 MiB of re-encoded validated page DTOs and five minutes overall, with one HTTP request at a time. It transfers labels rather than all full manifests. The legacy global tools keep their existing internal paging, selected anchors, actual draft/history readers, dirty guards and server evidence gates. A refreshed choice set requires existing unsaved-input confirmation. A failed or changed discovery does not expose a positive prefix as a complete global selection.

This preserves global workflow scope but is not a virtualized arbitrary-size selector or a total browser memory bound. Very large global option lists and performance remain explicit final-window acceptance work. Independent retained collection inspection remains usable while optional current-job discovery is unavailable.

Existing optional client-side text filters operate on the returned labels, which can be abbreviated. Use the root's server-side search or direct ID for a match beyond a long label's displayed prefix. Full original metadata is always obtained through the separate current-job read before navigation.

## API and index lifetime

| Endpoint | Semantics |
|---|---|
| `GET /api/job-inventory` | Query `q`, `status`, `limit` (1–100, default 50), opaque `cursor`, optional literal `refresh=true`. Unknown/repeated/malformed values refused. One complete page of an indexed operational overview. |
| `GET /api/job-inventory/:jobId` | No query parameters. Complete structural/ID-checked current manifest from a safe fixed path, at most 4 MiB for both input file and JSON response. Independent of index membership/age. |
| Legacy `/api/jobs` and `/api/jobs/:jobId` | Preserve their existing response/behavior for other callers. New normal overview/selection never silently falls back to them. |

Both new GETs retain the existing job-read authentication scope. They do not create private per-account ownership for globally readable jobs. `Cache-Control: no-store` and Authorization variation apply. There is no retained index file, audit decision, execution enqueue, source-file modification, repair, portal request or approval.

The API discovers lowercase canonical UUID-named root entries. Files/links under such names remain unavailable candidates; unrelated private/non-UUID installation entries are outside the job-candidate scope but count toward directory traversal capacity. A discovery checks safe paths, bounded regular single-link manifests, complete UTF-8/JSON and the existing manifest structural guard plus path/job ID equality. Missing, unsafe, oversized, malformed or unreadable candidates remain explicit rows. Aggregate-budget, directory-capacity or namespace-change failures refuse the whole discovery.

Discovery is sequential and builds a complete in-memory index of compact labels, complete title/filename search terms and unreadable rows. A second namespace observation must match the first before admission. It does not pin all manifest bytes at a single instant: each row is an individual file observation during discovery. The revision includes candidate namespace, indexed rows and search terms; it is a local content identity, not an independently signed observation.

The index lives at most three minutes between successful discovery and the next requested rebuild. Explicit refresh or changed UUID namespace triggers new discovery; ordinary page requests reuse a complete unexpired index. One discovery task is shared by concurrent readers. Its originating request's cancellation can fail other waiting readers; they receive no invented completed index or automatic retry. Current-job reads bypass the cache. API restart loses the cache; an old cursor can continue only if a complete rebuilt index has the identical revision and selection.

## Actual bounds and limits

- At most **20,000 root entries** per namespace traversal; at most **64 MiB** of stat-observed manifest bytes per discovery. Each file is at most **4 MiB**. The final namespace must still agree.
- At most **two active catalog/current-job requests** per API process and **one shared discovery**. Catalog requests have a 90-second cooperative deadline; direct current-job reads have 45 seconds. Client catalog deadline is 95 seconds, selected/open reads 45 seconds.
- Catalog response at most **1 MiB**, with at most 100 rows; the root renders 50. Display titles/filenames are capped at 512/256 JavaScript string units; search retains complete indexed names. A full selected manifest is independently read and checked.
- Browser global-choice discovery retains at most the complete bounded index described above; root catalog/history state stays separate. Page guards check exact scope/query/offset/revision, counts, IDs, complete expected page length and continuation presence.

Quotas do not establish total process RSS, raw/decoded object overhead, total disk usage, all application network activity or a transactional snapshot. Stale index labels can differ from fresh selected-job state. Per-page read success is not proof of original CSV integrity, completed execution, review equality, scientific effectiveness, normative semantic conformance or portal acceptance. Legacy clients retain their original bounds and behavior.

See the [implementation record](../research/job-catalog-implementation-2026-11-04.md). Final-window work must exercise real growth/search/pagination, malformed/unreadable candidates, refresh/index/namespace changes, concurrent discovery, cancellation/storage limits, selected-job continuity, global scope/anchor retention, async dirty-guarded navigation and full Node/Docker CSV-to-portal operation. Large review bodies remain a separate technical/acceptance requirement.
