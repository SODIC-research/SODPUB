# Current job selection, inventory and individual review

The later [paged review workspace](paged-csv-review.md) is now the normal review path. This document's complete browser-array join/submission remains available only through the explicit classic editor. Existing local/server classic drafts are preserved; new paged drafts are not silently converted into that older format.

The subsequent [paged discovery increment](paged-job-inventory.md) replaces this increment's normal complete-array inventory path and adds independent full current-job reads. The original individual-review transport/join and confirmed-write/unknown-effect boundaries described here remain in use. This document records the preceding increment's scope; it does not claim that one catalog page is every job.

**Unreleased after 1.145.0; source implementation, runtime/browser checks deferred.** This connects the main upload/job-selection/review flow to contextual bounded reads and separate write acknowledgements. It extends [controlled insight loading](insight-loading.md) without changing backend routes, execution evidence, review validation or publication policy. New transport/client guards/hooks/flows have not been executed as verification. Whole-flow acceptance remains scheduled for 23–30 November 2026.

## Inventory read lifecycle

The main app replaces independent fixed-interval fetches with one instance-scoped serialized reader and one coalesced successor. The next ordinary poll is scheduled **eight seconds after the previous request/body/parse cleanup settles**, including failures. Explicit refresh or a known write invalidates the old read generation, aborts its active request and queues a new complete read behind that cleanup. Several refresh intents share the queued successor; none start a parallel inventory GET in this root instance.

URL/base, request-header context, lifetime and read generation guard state updates. Cleanup aborts active reads and clears polling timers. Obsolete queued work cannot start after disposal; obsolete responses do not replace the current snapshot. The existing AuthenticationGate also remounts its app on account/access epoch changes, and the ordinary unsaved/busy guard remains in place. This is not cross-tab/server/distributed request serialization or a proof that browser cancellation immediately stopped API work.

Read `GET /api/jobs` as a complete JSON array under **16 MiB / 5,000 entries**. Check canonical lowercase UUID-shaped IDs, supported execution status, used summary fields, optional finite timestamp fields and duplicate IDs before accepting the array. Unknown/oversized/malformed responses yield no successful partial inventory. This validates the returned summary array, not every private file in the API data directory, complete owner inventory, input/pipeline integrity or permission to mutate a dataset.

The sidebar distinguishes reading, a completely read API response, and last-known/unconfirmed state. On read failure it retains the same-context last-known rows and their original observation time instead of claiming a freshly empty inventory. A known accepted job response can update the local list immediately; that does not mark the whole list freshly reconciled. A selected job absent from a later returned list stays selected with an explicit notice. Absence alone does not prove deletion, source availability or success/failure of the earlier write.

Newer known selected responses are not rolled back by a row with an older finite `updatedAt`. This is a client ordering aid, not a signed revision, filesystem fencing or independent source consistency proof. Actual execution, metadata and mutation endpoints retain their own current checks.

## Bound individual review inputs

Original suggestions and, for completed jobs, saved original decisions are read for the selected job/status/header context. A context-bound render exposes no previous job's data before effect cleanup; cancellation and post-decode checks reject late results. Ordinary inventory polling does not reload immutable review inputs merely because a new job object was allocated. Explicit retry reads the originals again and submits no decision.

The complete suggestion array is bounded to **32 MiB / 250,000 entries**. Validate unique nonempty IDs, used column/row/value/rule/confidence fields and optional indexing/title/rule/rationale fields. Preserve lexical values. Ignore arbitrary embedded `reviewDecision` data in the suggestions response: pending review choices still come from explicit local drafts, while completed choices come from the separately read original ledger.

For completed jobs, read `provenance/review-decisions.json` under another **32 MiB** bound. Require exactly one structurally valid original decision per original suggestion, rejecting duplicates, foreign IDs, omissions and malformed optional applied/value/rationale fields. Join with a map in linear passes; do not invent missing decisions or use repeated per-row `find`. A valid empty original suggestion/decision pair remains empty. These checks establish complete matching presentation inputs, not independent correctness, current CSV applicability, human identity, approval or first-package integrity. Those remain server/evidence responsibilities.

The separate read-retry control respects busy/registered-unsaved state. It never replays review submission or clears an unsaved draft as a recovery action. Existing local/server draft storage is unchanged. Inputs beyond these bounds need a separately designed scalable review/inventory workflow; no truncated prefix becomes a complete editable review. Limits concern returned bytes/entry counts, not whole browser memory or hard parser CPU preemption.

## Write acknowledgement versus later observation

Upload and review continue to send exactly one explicit ordinary POST with `Prefer: respond-async`. A local pending ref prevents duplicate dispatch before a state rerender in this app instance. Requests reject redirects and have a **180-second cooperative client deadline**; timing out or closing the client does not undo server work. No new server idempotency key, automatic POST retry, rollback or publication is added.

A successful HTTP response must also yield a bounded **4 MiB** structurally valid job summary. Review additionally requires the exact requested job ID. Only then does the app select the returned job, retain it locally and announce the existing HTTP submission acknowledgement. HTTP 202 means queued/accepted work, not completed CSV processing. Existing event names gain explicit response-status and `http-accepted` metadata; these are client observations, not scientific effectiveness or task-duration measurements.

The follow-up inventory read runs independently. Its failure produces a list-reconciliation warning and **does not reclassify the already confirmed upload/review as failed**. The mutation busy state ends after acknowledgement; it is not held for a slow read-only list update. Server 400/401/403/404/409/413/415/422/429 responses are shown as request rejection; their bounded error payload is read once. A rejection status is not a claim that no temporary/private file was written.

Lost responses, redirects, deadlines, 5xx responses or invalid/unreadable success bodies remain **unconfirmed**. Keep the upload file or review inputs, warn about possible earlier acceptance and request only a safe inventory reread. Never infer that nothing happened or repeat the POST automatically. An explicit operator must inspect current job/execution state before deciding on another submission. The subsequent [source-bound upload increment](bound-job-uploads.md) adds fixed-ID admission, a browser-retained request and pinned GET reconciliation to normal uploads. Review submission retains the uncertainty semantics described here; upload reconciliation does not prove processing or publication success.

App-lifetime checks prevent old callbacks from updating the disposed screen or attributing later client telemetry through a replacement app's access context. They do not cancel an already accepted backend operation. Backend execution receipts, source bindings, locks, ownership, queued-write and recovery rules remain authoritative.

## Shared transport and verification scope

The existing insight JSON transport is extracted into a lightweight shared frontend reader; its original three-active/sixteen-queued report pool and default 8 MiB/45-second scope remain separate. Both paths use strict JSON content/status handling, no redirect/retry, bounded returned body collection, fatal UTF-8 decode and reader cleanup. Error payload parsing is explicitly bounded and does not imply success. Business guards are separate from JSON transport success.

The workspace read deadline is **45 seconds per active inventory read or complete review-read pair**; queued successors wait for old cleanup rather than stealing its lifetime. Concatenation, decoded strings/objects, retained rows/inputs, browser network buffers, other clients and process RSS are outside byte quotas. Cancellation/deadlines remain cooperative; no hard network/parser/process kill is promised.

No backend/core/public API/dependency/root-script/container/configuration/version change is introduced. Compilation/static file observations do not prove runtime settlement, ordering, body limits, large-corpus usability, legacy compatibility, actual review equivalence or end-to-end Node/Docker behavior. Final-window work must verify those scopes plus accepted-write/list-failure separation, unknown effects, duplicated/torn/foreign decisions, status/account transitions, draft preservation and actual portal workflows. See the [implementation record](../research/job-workspace-implementation-2026-10-31.md).
