# Cooperative stop of background operations

Unreleased after finalized **1.145.0**. The [retained post-processing queue](local-post-processing.md) accepts explicit stops, including a running operation. The later eighth [public CSV hosting kind](public-csv-distribution.md) adds its protected `publishing-distribution` fence; it finishes the original PUT/public-read observations without rollback. Source implementation, production builds and type checks are separate from **deferred functional, browser, concurrency/interruption and portal verification**. See the [original implementation record](../research/post-processing-stop-implementation-2026-10-24.md).

## Meaning of a stop

A stop is a retained **request**, not proof that computation has ended, files were restored or a remote transfer was undone. A queued request stops before execution. A running request is examined at the next cooperating checkpoint, before entering a protected completion section. Computation inside a function, validator, file copy or ZIP builder is not preempted; latency depends on reaching that checkpoint. There is no worker/thread termination, socket abort, hard deadline, rollback, automatic repair, restart or new attempt.

The operation remains `running` until the actual domain invocation and its cleanup return or throw. Only then can the journal record `cancelled` with stop status `stopped`. Files written before the stop may remain changed; RDF temporary-file cleanup follows the existing exporter, whereas archive/composition partial attempts remain available under their existing protocols. A cleanup failure records actual failure rather than inventing successful cancellation.

The coordinator serializes stop requests and checkpoint/fence updates under the operation-store lock, independently of the held job mutation lock. Whichever persisted action reaches that lock first establishes whether the checkpoint can stop or must finish. A retained `commitFence` is written **before** entering each protected section. It is an operational boundary, not proof that the commit or transfer succeeded.

| Kind | Cooperating checkpoints | Protected completion |
|---|---|---|
| `metadata-validation` | Draft reading, local RDF validation, artifact/report/materialization writes and official validation | Before persisting approval and refreshing dependent workbench/signoff/CKAN metadata state |
| `package-refresh` | Preparation, directory/checksum assessment, recording assessment and preparing finalization | Before final checksum rebuild and working ZIP replacement |
| `instance-rdf-export` | Model validation and writing export files | Before the retained export-directory rename, then independent retained-file verification |
| `archive-create` | Copying, validating copy, ZIP creation, current-source checking and receipt recording | Before final directory rename, including finalization of a previously complete pending attempt |
| `composed-rdf-retain` | Model/current-scope validation, checking/reusing/writing snapshot | Before snapshot-directory rename, then independent snapshot verification |
| `ckan-publication` | Input/preflight validation and before entering the publisher | Entire publisher call, including its preparation and remote requests |
| `piveau-publication` | Input/preflight validation and before entering the publisher | Entire publisher call, including its preparation and remote request |

After a fence, the stop remains visible but the protected section is allowed to return its actual success/failure. This is especially important for remote effects: the feature does not abort a publication whose request may already have reached the portal. Returned connector acceptance/rejection/uncertainty retains its ordinary meaning. Existing publication-inspection barriers remain unchanged. Reusing an already retained RDF/archive/composition can also finish before another checkpoint is reached; it is not retrospectively relabeled stopped.

## Retained protocol and endpoint

`POST /api/jobs/:jobId/operations/:operationId/stop` requires the current data-steward/admin authorization (or the existing local mode), explicit `confirmed=true`, actor/rationale, a new lowercase v4 `controlId` and the operation's accepted **`requestSha256`**. The latter binds the exact fixed job/operation intent independently of rapidly changing progress revisions. It never addresses another attempt, job or generation.

One stop is retained per operation. Repeating exactly the same control ID, original intent hash and normalized actor/rationale returns that original control without starting another operation. A different control conflicts. A terminal operation without that stop returns a conflict; there is no backdated request or fabricated cancellation. Personal identities are server-checked again on each control/reconciliation request. The existing revision-bound `/cancel` remains queued withdrawal with its earlier contract.

HTTP **202** means a running operation's stop request is retained, not that it has stopped. HTTP **200** describes a queued stop or exact reconciliation. `GET /api/jobs/:jobId/operations/:operationId` remains read-only inspection. The response is the existing operation observation with optional versioned `stop` and `commitFence` fields; old records without them retain their existing meaning.

`stop.schemaVersion` is `sodpub-operation-stop-1`. It preserves control ID, accepted operation hash, request time, actor/rationale and optional personal account evidence. Terminal `resolvedAt` equals the actual operation `finishedAt`, with conservative `effects` and the applied checkpoint when relevant:

| Stop status | Operation phase | Meaning |
|---|---|---|
| `requested` | `queued` / `running` | Retained intent; no terminal stop outcome yet |
| `stopped` | `cancelled` | Stopped at the named checkpoint or before queued execution; inspect possible partial effects |
| `completed-before-stop` | `succeeded` | Actual operation result returned before the stop could be applied; preserve that result |
| `failed` | `failed` | Actual failure, including possible cleanup failure; not successful cancellation |
| `interrupted` | `interrupted` | API startup classified unfinished work under the existing non-replay rule |

This is a mutable checksum-checked operation journal, not a signed or independently anchored scientific receipt. Domain files, control journal and audit observations remain separate commits. Failed journal persistence never authorizes an invented terminal outcome. The accepted control, checkpoint/fence, observed actual result and actor remain distinguishable.

## Partial effects, inspection and new work

A stop after the conservative `effects-starting` boundary records possible partial effects, even if a later inspection finds no changed files. Applied stops with possible effects require explicit revision-bound actor/rationale inspection through the existing `/acknowledge` endpoint **before another queued background operation for that job is accepted**. Acknowledging preserves `cancelled`, stop evidence and error; it does not repair files or assert success. Ordinary editing/inspection can still be used to understand or correct current state. Fresh execution requires a new operation UUID, current preview/confirmation and the existing uncertainty acknowledgement when retrying a possibly effective attempt.

Existing interruption/failure rules otherwise remain in force. At startup, unfinished queued/running records are marked interrupted and a pending stop is settled as interrupted. Nothing resumes or replays automatically. A crash after domain commit but before terminal journal recording remains uncertain. Old records are not upgraded into successful stop observations. This feature does not authorize ownership-claim recovery or bypass the [single-owner lifecycle](api-data-ownership.md).

An archive stopped before its rename may have a complete or incomplete retained attempt. The existing **reconcile complete archive** action is also available for stopped archive operations: it only verifies/finalizes an already complete original attempt under its original ID/identity. The operation's stopped phase remains historical evidence. Missing/incomplete attempts do not trigger new copying. Other retry and retained-export reuse rules remain independent.

## Workbench and monitoring

The per-job background panel exposes a separately confirmed stop selection with actor/rationale. Confirmation is bound to the exact operation/control identity; a newly running operation cannot inherit it. The page displays a request separately from its actual outcome and warns about an already entered protected completion section. Parent input/busy/navigation handling combines stop activity with existing operation submissions/downloads.

Before POST, the browser retains one exact copy per job/account in tab-local session storage. This envelope is bounded to **16 KiB**, contains the fixed control/operation IDs and intent/notes, and contains no access key. Storage failure prevents a new submission. A lost response leaves the copy available after reload. **Check server stop state** uses GET only. If the exact request is found, the checked copy can be cleared. If not found while the operation is still queued/running, the operator may explicitly confirm resending the identical body/ID. There is no automatic POST, new retry ID or operation restart. Current authorization still applies. Malformed, context-mismatched or conflicting copies are refused; the client also refuses to clear a copy changed during its request. Removing the local copy never clears a server stop. Session storage is not an independent integrity anchor against its operator.

Reads use a **30-second** client deadline, fatal UTF-8 decoding, a **256 KiB** response bound and shared operation/stop structural guards. Job/account/API/intent/control bindings are checked before results are adopted. Session storage is neither encrypted nor a guaranteed browser-crash recovery store. Ongoing server work is independent of the browser connection.

The global and selected-job observations retain the previous portal-only `inspectionRequired` count. Separate optional `stopRequested` and `stoppedInspectionRequired` counts cover the complete selected scope; the existing needs-inspection filter includes applied partial-effect stops before pagination. Original phases, stop identities, actor, protected-completion messages and partial-effect warnings are visible independently of the selected dataset. These remain observations of the one API owner's retained store.

The original limits remain: **2,000** global records, **100** per job, **128 KiB** per stored envelope and **32** recent history entries. A stop never evicts history entries beyond that existing bounded history policy, deletes files, purges incomplete attempts or silently enlarges storage quotas. There is no multiple-API/distributed fencing, general incident repair, hard process preemption, cancellation of initial CSV work through this endpoint, or migration of broker process instances. Initial CSV controls retain their separate workflow.
