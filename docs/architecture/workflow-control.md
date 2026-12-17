# Retained workflow control

**Later Unreleased process boundary (6 November 2026):** new managed intents run the computation described below in an [API-owned private Node child](initial-computation.md). Queue/job ownership, acknowledged receipt/control validation and terminal acceptance remain in the API until actual child close. Local sections and individual version-2 Zeebe activations use the same boundary; historical/explicit legacy paths remain distinct. This later source change is not covered by older runtime results. New IPC/process/control/recovery/Node/Docker behavior remains unverified.

Implemented in prepared version **1.145.0**. The workbench provides common pause, resume and cancellation controls for the API's initial CSV analysis/packaging workflow, with either local or optional Zeebe coordination. Post-packaging [controlled-interruption tests](../research/execution-recovery-verification-2026-10-21.md) verify local paused/cancelled review boundaries and current explicit resumption on Windows and Linux. Control races during computation, browser control/recovery flows and real Zeebe cancellation remain separate checks.

These controls govern unfinished computational work. Subsequent semantic/metadata changes, privacy approval, release freeze and CKAN/piveau transfers retain their separate gates. Cancelling initial processing does not undo a portal transfer, delete data or invalidate an already completed package.

## Workbench behavior

Open **Execution and recovery**, enter a responsible person and rationale, then explicitly confirm an available action. Names are asserted inputs under the existing optional token/role-header authorization model; they are not independently authenticated reviewer identities.

| Current execution | Available operation | Result |
| --- | --- | --- |
| Queued, executing, awaiting review | Pause | Save the request; stop at the next cooperative checkpoint |
| Unfinished or failed | Cancel | Stop further API computation; retain source, decisions and existing files |
| Paused | Resume | Check unchanged inputs/code; restart the interrupted computational section, or return to awaiting review |
| Failed | Existing checked retry | Explicitly authorize another attempt using retained inputs/decisions |
| Completed | No workflow stop/restart | Later publication operations remain separate |
| Cancelled | No resume/retry | A new processing run needs a new upload |

An incoming cancellation can replace an outstanding pause request. Competing requests must present the latest control revision; an old form receives 409 instead of overwriting a newer choice. Paused/cancelled jobs have explicit lifecycle status rather than pretending to be failed or successfully completed. The service dashboard shows current paused jobs and cancelled jobs retained in storage.

## Cooperative stopping and resumption

Later Unreleased [API-shutdown quiescence](execution-quiescence.md) is a separate internal transition: after existing user-control checks, eligible computation returns and the API retains queued continuation after actual child close. It creates no actor/rationale or pause/cancel request. Actual starts and separate orderly-stop credits preserve the crash budget; existing API/Docker deadlines still apply. This new source path is not covered by older control tests.

```mermaid
stateDiagram-v2
  [*] --> Queued
  Queued --> Executing
  Executing --> AwaitingReview: preparation retained
  AwaitingReview --> Queued: decisions sealed
  Executing --> Completed: closed package and retained receipt
  Executing --> Failed: computational error
  Executing --> Queued: orderly API shutdown after computation return
  Queued --> Paused: pause applied
  Executing --> Paused: next checkpoint
  AwaitingReview --> Paused: pause applied
  Paused --> Queued: checked resume of interrupted section
  Paused --> AwaitingReview: checked resume of prepared review
  Queued --> Cancelled: cancel applied
  Executing --> Cancelled: next checkpoint
  AwaitingReview --> Cancelled: cancel applied
  Paused --> Cancelled: cancel applied
  Failed --> Queued: explicit checked retry
  Failed --> Cancelled: cancel applied
```

An accepted stop request is not an immediate process kill. The API checks saved requests before starting computation, at the awaited core progress boundaries and after preparation. A long synchronous CSV operation or ongoing file operation must reach such a boundary first. The HTTP request itself also needs an available API event loop.

Pause stops the current section rather than saving a JavaScript instruction pointer. Resuming a partially executed prepare/complete section runs that section again with the same verified inputs and any sealed decisions. Output timestamps and package bytes can change. If preparation was already retained at the review boundary, resume returns to that review without regenerating suggestions. Explicit automatic approval still seals its policy decisions before continuing; it is not reclassified as human review.

The last stoppable completion checkpoint precedes final package creation. Once the ZIP has closed successfully, completion wins over a request that arrived too late. That request remains visible as **not applied**, and the job stays completed. Similarly, an unfulfilled pause does not mask a computational failure. No previously completed job is offered cancellation or replay through these controls.

Resume verifies the original source hash, title/description, implementation binding and appropriate prepared-evidence/decision hashes under the existing job lock. The paused execution revision must still match. Resume and explicit retry create a new intent epoch; an old stop request cannot unexpectedly stop this newly confirmed execution. Changed code or inputs block resumption rather than silently changing the computation. Legacy jobs without an execution journal do not gain controls until the existing supported review-adoption path creates their intent.

## Durable request and application state

The private root `execution-control.json` stores the current sequence and latest 100 request records, bounded to 512 KiB. Requests have stable UUIDs, action, intent epoch, actor, rationale and timestamp. Writes use the shared same-directory durable JSON replacement helper. The read path checks file type, schemas, identifiers, contiguous retained sequences and bounded fields. An invalid control file blocks normal control/processing instead of being overwritten with an empty history.

The request writer uses a separate short control lock. It never waits for the long-held pipeline mutation lock while holding that control lock. The owning executor applies a request under the job lock, then records its applied ID, paused/cancelled phase and any resume phase in `execution.json`. Queue entries are released without deleting dataset files. Existing operational audit calls retain requested/applied/resumed records separately; they are not a transaction with these files.

The two revisions have distinct purposes:

| Binding | Meaning |
| --- | --- |
| `execution.control.epoch` | Current execution intent; stable across progress and the prepare/review/complete boundary |
| `execution.control.revision` | SHA-256 of the exact current control history; changes on a new request |
| `execution.revision` | Exact execution journal revision; required when resuming a stable paused state |

Thus live progress does not continuously invalidate a pause form. Retry/resume commit their new epoch under the same short control lock used by request writers. Requests accepted while a computational section is active survive browser disconnection and API restart. Startup checks them before scheduling local recovery or waiting for Zeebe activation; paused/cancelled work is not automatically restarted. Convenience lifecycle manifests are reconciled from retained execution state. Persistent filesystem failures remain visible as recovery issues and can require operator repair/restart; they do not authorize a different computation.

Execution history remains bounded to 100 entries; control status exposes the latest ten request records and the latest request's requested/applied/not-applied/superseded outcome. This is not an unbounded complete control-event archive. The separate [operational audit ledger](operational-audit-ledger.md) retains the received audit calls subject to its own limits and failure semantics.

## Zeebe coordination

The [two-stage adapter](zeebe-execution.md) preserves the original broker binding through pause/resume. An API pause is **not native broker suspension**. A broker task can be activated or a previously published review message can correlate while the API is paused, but a matching activation observes the pause and cannot schedule computation. The worker releases paused tasks with a retry/backoff that re-observes status; only an explicit SODPUB resume authorizes work again.

API cancellation first establishes the local stopped state. For a bound process, the retained journal derives a cancellation command containing that exact process key and request ID. The worker sends `CancelProcessInstance` and reports one of two observations:

| Observation | Meaning |
| --- | --- |
| `cancelled` | The broker acknowledged the cancellation command |
| `not_found` | The broker returned NOT_FOUND under the worker's credentials; prior termination, completion and authorized visibility are not independently distinguished |

The API checks the job, private correlation token, process key and original applied request ID before retaining the observation. Until then, the workbench shows broker cancellation pending. A lost acknowledgement leads to another command attempt; if the original cancellation succeeded, that retry can legitimately produce NOT_FOUND. This is not an independent historical process query or proof of the reason for absence. Where full broker termination needs confirmation, inspect the broker separately; the API always keeps its own further computation stopped.

A cancellation accepted before any process was bound suppresses new start messages. A start already in flight can still create a process. Its first matching activation is bound to the cancelled job, cannot run computation and generates cancellation intent. Another process cannot take over an existing binding. As with the adapter itself, unexpected duplicate processes, credential/tenant visibility problems, broker-state loss, generic incident repair and process migration still require separate operator handling.

Cancellation commands do not require shared filesystem access by the worker and do not erase evidence. They repeat from retained intent until an exact observation is saved. API/worker upgrades must use matching source builds. One API process still owns each data directory; the controls do not implement distributed leases or arbitrary cancellation of other services.

The NOT_FOUND interpretation follows the official [Zeebe 8.5 CancelProcessInstance RPC](https://unsupported.docs.camunda.io/8.5/docs/apis-tools/zeebe-api/gateway-service/#cancelprocessinstance-rpc), and the installed SDK's typed cancellation API. Neither reference establishes tested recovery for this implementation.

## API and package context

| Endpoint | Response |
| --- | --- |
| `POST /api/jobs/:jobId/execution/pause` | 202 with current execution observation; request may still be pending |
| `POST /api/jobs/:jobId/execution/cancel` | 202 with current execution observation; broker termination may still be pending |
| `POST /api/jobs/:jobId/execution/resume` | 202 after verified resume intent, preserving original engine/broker ownership |
| `GET /api/jobs/:jobId/execution` | Phase, control epoch/revision, provisional available actions, latest request/outcome, bounded history and broker observations |
| `POST /internal/sodpub/zeebe/jobs/:jobId/cancellation` | Machine-only exact cancellation observation, 204 |

All three public mutations require `confirmed: true`, `epoch`, `controlRevision`, a nonblank `actor` up to 256 characters and a nonblank `rationale` up to 2000 characters. Resume additionally requires `revision`. Operator/data-steward or admin authorization uses the existing optional API model; the internal callback always requires the separate worker bearer credential. Stale choices return 409. A 202 means retained control intent, not immediate interruption, publication approval or broker success.

Default synchronous upload/review callers can now receive a stopped lifecycle manifest if a concurrent control intervenes. Review returns 202 without pretending to have `qualityAfter` when packaging was stopped. The frontend continues to use asynchronous requests.

Final API-generated package context additionally retains the current attempt, intent epoch and at most 25 execution/control/retry/recovery observations from the bounded journal. Private request actors/rationales and correlation tokens are not copied into that context. The existing core log remains the log of the current local computational attempt. Cancelled work is not promoted into a completed package; its private files remain available for inspection under the existing access model.

## Verification boundary

The dated [implementation record](../research/workflow-control-implementation-2026-10-18.md) preserves the original static checks and deferred verification state. The later [recovery record](../research/execution-recovery-verification-2026-10-21.md) supplies bounded local runtime evidence.

Core/API/worker builds, OpenAPI regeneration and frontend type/production compilation cover static integration. Controlled tests now pause/resume/cancel synthetic jobs through the actual API, retain paused/cancelled states across process termination and reject stale resume or terminal cancellation changes. This covers review boundaries, not every during-computation race, browser recovery path or live broker outcome. Retained intermediate files can include partial/generated reports; they are not finalized cancelled releases. These controls do not establish exhaustive recovery, complete audit coverage, eight independent BPMN workers or empirical research effectiveness.
