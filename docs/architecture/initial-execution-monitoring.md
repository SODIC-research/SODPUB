# Initial CSV execution monitoring

Unreleased source implementation after finalized **1.145.0**. In **Service status**, **CSV processing across datasets / CSV-Verarbeitung aller Datensätze** shows the initial execution coordinator independently of the selected dataset, service probes and later background operations. This connects the API queue, retained review boundary and first-package completion into one paged view. It requires at least the auditor role when authentication is enabled; ordinary local mode remains usable.

## Read path and scope

```text
GET /api/execution/jobs?filter=all
GET /api/execution/jobs?filter=processing
GET /api/execution/jobs?filter=awaiting-review
GET /api/execution/jobs?filter=needs-attention&jobId=<exact-lowercase-UUID>
GET /api/execution/jobs?filter=all&before=<nextBefore>
```

The owner initializes a bounded inventory of the data directory's immediate UUID entries before normal executor recovery. Safe regular manifests supply display-only title/original filename previews and original creation dates. Each successful validated journal read and each committed executor write updates a small projection; it retains no CSV cells, full metadata, review contents, raw error messages, actor/rationale, private broker correlation values or filesystem paths. Newly accepted initial intents enter the same inventory. Missing requests for arbitrary job identifiers do not manufacture inventory rows.

The endpoint reads this **API-owned cache**, not every job file again. An observation timestamp says when the page was constructed. `journalObservedAt` says when this process last read or committed that execution journal, while `updatedAt` is the retained journal's own time. `inventoryObservedAt` records initialization/addition. None establishes continuously running computation or current file integrity. Changes made outside the single cooperating owner are not watched; restart/ordinary validated reads are needed to observe them. A monitor read never repairs files or grants replay permission.

Every page contains at most **50** rows, with missing creation dates first, then creation date descending and UUID ascending. `before` is an exclusive job cursor, not a timestamp or an execution phase. It must exist in the selected job scope, but can remain valid after its phase stops matching the filter. Counts and `selection.total` cover that complete selected scope before filtering; `selection.matching` reports the full filter match count before taking the page. `retained` is the complete installation inventory count. Each page is a fresh observation; paging does not freeze the queue.

## Meaning of a row

| Observation | Meaning |
|---|---|
| Managed | A structurally valid execution journal was read or committed by this owner. Show its retained phase, operation, attempt, progress and local/Zeebe protocol. |
| Without execution journal | The ordinary executor reader confirmed a missing journal without managed evidence that would forbid legacy adoption. Display the legacy manifest state separately; do not invent managed progress or retry eligibility. |
| Execution unknown | No successful journal or ordinary legacy observation is available. This remains an issue, even when a manifest is valid. |
| Storage/journal issue | Manifest, execution read or recovery is unavailable. A previous valid journal can remain visible as historical; it cannot be downgraded to a healthy legacy row after a later failure. |
| API execution slot | The job currently owns this process's serial execution slot. Not CPU utilization, an ETA or a distributed lease. |
| Queue position | One-based position in this process's pending dispatch queue. Not the broker queue. |
| Waiting for broker | The retained Zeebe phase is queued and this process has no dispatch ticket. Not proof of broker connectivity, a pending message or a live process instance. |
| Bound broker task / result ready | Most recently bound version-2 task and whether its API result receipt was retained. Not broker completion acknowledgement or instance termination. |
| Code differs | Retained implementation fingerprint differs from the current API. Historical completion remains historical; this view cannot authorize replay with changed code. |
| First package completed | Initial execution completed. Later editable packages, metadata/privacy approvals and portal state require their separate checks. |

`processing` filters managed queued/executing phases. `awaiting-review` also includes legacy manifests awaiting review. `needs-attention` includes any row issue, managed failed/paused execution, an unfinished code mismatch, or a legacy preparing/running/failed/paused manifest. A job is counted once in attention even if several causes apply. Paused and failed counters refer to managed phases; the legacy status remains explicit in its row. Completed/cancelled history is excluded from the unfinished-code counter. Counter categories can overlap.

The browser shows the applied UUID scope separately from the input draft, offers the four filters and forward/back paging, and can save the current confirmed page as JSON. The JSON is the displayed bounded observation, not a complete installation export or recovery record. Opening a dataset reuses existing workbench selection, busy guards and the unsaved-edit confirmation. Missing jobs and cancelled navigation preserve the observation. The monitor supplies no start/retry/resume/pause/cancel/acknowledgement controls.

## Bounds and failure behavior

- At most **10,000** UUID entries in the owner inventory. Discovery checks canonical names, direct entry types and the namespace again after reading. Duplicate canonical names or an incomplete/changing/oversized inventory return **503** for the entire endpoint; no partial success page is returned. This monitor limit does not stop the execution coordinator from accepting or retaining work.
- Startup manifests use a **4 MiB** bounded regular-file reader with fatal UTF-8 decoding and path/handle identity checks. Root links and non-directory UUID entries remain unsafe observations. Unsupported/unreadable manifests remain rows; they are not silently absent from the monitor.
- Original title/filename previews use at most **160 UTF-16 units** with an explicit truncation flag. The retained progress step uses at most **256 units**; an oversized progress field becomes a journal issue, not a silently complete progress view.
- Every server page is checked against **512 KiB** before delivery. Browser reads enforce that limit before UTF-8/JSON decoding and check the shared response structure, returned scope/filter/cursor, identifier uniqueness, row shape and count relationships. These checks do not replace server authorization or prove artifact integrity.
- Requests use no-store, reject redirects, have a 15-second deadline and cancel obsolete contexts. Visible automatic refresh runs every 15 seconds. Failed refreshes retain only the same-context observation, visibly stale; 401/403 clears it. Scope/account/page changes hide the preceding context. Observations become stale after 30 seconds without a successful response. Closing the dashboard unmounts the reader.

Ordinary manifest listing additionally rejects unsafe directories, oversized/unreadable JSON, unsupported shapes and job-ID mismatches before sorting valid manifests. In particular, a JSON `null` or malformed creation date can no longer break that sort and prevent the monitor from starting. This list still returns only valid manifests; the execution monitor is the place that retains malformed UUID entries for inspection. No files are deleted, migrated or automatically repaired.

The same source increment corrects manual review ordering: verify the prepared source/results while the operation is still `prepare`, then validate and seal decisions before committing the `complete` transition. The new completion/finalization protocols require that order. Legacy review adoption still uses its existing explicit path.

See the [implementation record](../research/initial-execution-monitoring-implementation-2026-10-24.md). Build/type/OpenAPI observations are source checks. Functional, browser, broker and recovery behavior remains unverified for this increment; earlier release results do not cover it.
