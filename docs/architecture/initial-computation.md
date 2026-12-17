# API-owned initial computation process

Unreleased source implementation after finalized **1.145.0**, 6 November 2026. New managed uploads delegate initial CSV preparation and completion to a private Node child process. The API retains the queue, exclusive data-directory claim, job mutation lock, execution journal, controls and acceptance of core receipts. Existing standalone core/CLI use and explicitly retained legacy paths keep their own invocation contract. Functional, browser, interruption, IPC and Node/Docker verification remains deferred to **23–30 November**.

## Ownership and execution

**Later Unreleased shared transport (6 November):** [selected semantic calculations](semantic-computation.md) now use the same parent-side actual-close transport. The initial adapter retains its public protocol, task/result policy, callback mapping and original child. This refactor does not extend older runtime evidence to either path.

```mermaid
sequenceDiagram
    participant API as Single API owner
    participant Child as Private Node computation
    participant Core as Existing core stages and writers
    API->>API: Acquire job lock and verify retained inputs
    API->>Child: Fixed interpreter, code snapshot and request identity
    Child->>API: Matching readiness observation
    API->>API: Persist process observation
    API->>Child: Dispatch exact operation and optional task
    Child->>Core: Run existing preparation or completion
    Core->>Child: Cooperative checkpoint or progress receipt
    Child->>API: Await callback acknowledgement
    API->>API: Check controls and persist accepted receipt
    API->>Child: Acknowledge or refuse
    Child->>API: Small result or classified failure
    API->>API: Await actual child close and pending journal writes
    API->>API: Validate result and apply normal job transition
```

The existing queue remains serial. Local coordination uses one preparation process and, after review, one completion process. The [version-2 Zeebe adapter](eight-task-zeebe.md) invokes a separate owned computation for each existing task activation; version-1 bindings keep their two sections. This is a process boundary inside the existing Node/API deployment, with no additional Docker service, port, unauthenticated route or distributed mutation authority. The broker worker still requests API-owned tasks rather than writing dataset files independently.

`initialComputation.ts` is the initial job-policy adapter around the shared low-level `ownedComputation.ts` driver. `initialComputationChild.ts` is a private compiled entry, never started by importing the core index. A caller must retain exclusive installation/job ownership until the returned promise settles. The normal API integration holds its existing job lock across process startup, every callback and actual close.

New execution intents retain `sodpub-initial-computation-1` alongside their preparation, completion, finalization and writer protocols. Current managed execution requires that marker; a missing marker cannot silently opt a current job into the old direct path. Historical journals are not rewritten. Existing implementation fingerprints continue to govern replay eligibility, and the explicit missing-journal legacy-review fallback retains its prior computation path.

## Interpreter, code and request binding

The driver uses the API's `process.execPath`, one explicit `--max-old-space-size=1024` argument, the fixed compiled child entry and an exact request UUID. Readiness must match child PID, Node version, platform, architecture and execution arguments before dispatch. A controller UUID distinguishes successive API lifetimes; the retained observation includes parent PID, job, operation and optional task.

API initialization captures a second compiled-core digest from the **same bytes** used for its existing implementation fingerprint. Sorted recursive rows contain relative `.js` paths, lengths and SHA-256 values, excluding `.test.js`; the digest is SHA-256 of their JSON array. The child compares that expected `coreSha256` with disk before computation and again before reporting success. Symlinks and non-regular entries in the selected tree are refused. A persistent rebuild mismatch fails admission rather than confirming a result under the API's older snapshot.

These are on-disk read-window comparisons. Static module imports precede the first child scan; the comparisons do not independently attest loaded code, catch every transient concurrent replacement, preserve executable dependencies or cover the OS/native libraries. Keep code immutable while an installation runs. Existing [Node preservation](node-runtime-preservation.md), build inventories and deployment handoff retain their separate scopes. The execution context records both `computationOwner: single-api-process` and the selected child runtime; process placement does not transfer authority.

The child inherits business configuration and credentials needed by the original core. `NODE_OPTIONS`, Node IPC channel variables and `SODPUB_DEVELOPMENT_SESSION` are removed; parent loader/debug flags are not inherited through `execArgv`. This is a trusted application process, not a security sandbox.

## Callback and result boundaries

Core checkpoints and progress callbacks cross private advanced-serialization IPC. IDs must be monotonic and belong to the one dispatched request. The child waits for the API acknowledgement; the API serializes callbacks, validates existing source/code/submission/receipt bindings, persists its journal and applies the existing cooperative pause/cancel checks before acknowledgement. Original parent interruption errors retain their class in the driver, allowing normal paused/cancelled handling.

The child calls the same staged preparation, completion and finalization functions. The final preparation task uses the latest acknowledged preparation receipt as its minimum anchor. Ordinary human preparation returns delimiter and proposal count rather than transferring complete profiles and suggestions back to the API. Automatic review additionally transfers decisions generated by the existing unattended policy; the API still seals and validates them through its normal path. Partial task results identify the exact task. Completion returns the expected package path and quality summary; the API retains package hashing and terminal job transitions.

| Boundary | Implemented setting | Scope |
| --- | --- | --- |
| Child V8 old space | 1024 MiB requested | Not measured RSS, total memory or a Docker cgroup quota |
| Readiness | 60 seconds | Startup only; no overall computation deadline |
| Pending callbacks | 8 | Private checkpoint/progress requests |
| Serialized progress | 1 MiB | Application check before acknowledgement; not a transport allocation guarantee |
| Serialized result | 129 MiB | Includes potentially large automatic decisions; main-process deserialization/validation remains |
| Private stderr tail | 16 KiB | Stream is drained and hashed; only the bounded tail is retained |

Forking does not make all API work bounded or asynchronous. Input serialization, automatic decisions, existing journal validation, receipt reads, hashing and post-processing can still consume API CPU/memory. Whole-flow responsiveness and resource behavior require measurements; compiler success cannot establish them.

## Close, controls and recovery

**Later source change on 6 November:** the initial executor now requests [orderly quiescence](execution-quiescence.md) at eligible checkpoints when API close starts. A queued continuation marker is retained only after the computation returns and any started child has its matching close observation. User control, failed progress, actual start counts and orderly-stop credits remain separate. The driver/deadline/orphan limits below still apply; this path has not been exercised under work.

Success requires a valid matching result, exit code zero, no signal, no pending callback and actual child `close`, followed by pending parent writes. A result message, IPC disconnect or process `exit` alone cannot release the caller's lock. Node distinguishes process exit from `close` after stdio closure; this integration deliberately waits for the latter. See the pinned [Node child-process lifecycle](https://github.com/nodejs/node/blob/v24.14.0/doc/api/child_process.md#event-close).

The child disconnects and exits naturally after its computation unwinds. The driver does not force-kill or unreference it. Loss of the parent channel rejects pending callbacks and prevents further acknowledged work, but a running synchronous section or filesystem operation can finish before reaching another checkpoint. Natural exit avoids the forced truncation semantics of `process.exit`; see [Node process lifecycle](https://github.com/nodejs/node/blob/v24.14.0/doc/api/process.md#processdisconnect). This does not prove filesystem durability or absence of orphan work.

The computation driver has no hard preemption or whole-computation deadline. The existing API entrypoint still has its separate `SODPUB_SHUTDOWN_TIMEOUT_MS` budget (30 seconds by default): expiration force-exits the API with code 1, without a confirmed clean shutdown or normal claim release. The development coordinator also refuses a replacement without its clean-stop acknowledgement. A successful normal close must await delegated work; a timed-out stop is an unconfirmed stop that requires inspection. Docker/OS termination policies remain additional boundaries.

The detached child avoids being treated as a disposable console group, but it can outlive an abnormal or timed-out API termination. Before offline ownership recovery, snapshot/restore or another writer starts, the operator must stop **all API instances, their computation children, maintenance commands and restart policies**. A missing API PID or a retained `exited` observation is insufficient proof that the installation has no writers. Follow [data ownership and offline recovery](api-data-ownership.md); never delete a claim merely because the API port is closed.

## Status and private evidence

The private `execution.json` is in the job root, outside `sodpub-output`; it retains the latest process observation and bounded stderr tail. Existing execution history and audit events retain lifecycle transitions. The API's explicit status/audit projection removes raw stderr bytes and unknown properties; it exposes only count, hash and truncation alongside process metadata. No stderr content is automatically inserted into the public dataset package.

The existing execution endpoint and bilingual workbench details display the **last retained observation**, with PID, phase, time and optional exit code. This is not a fresh OS liveness check, continuous metrics dashboard, approval, final package validation or independent process attestation. The existing service monitor remains separate.

## Required final-window verification

Run human/automatic preparation and completion, all eight Zeebe activations and retained legacy paths; compare actual outputs and sealed decisions with the original algorithms. Verify malformed/large IPC, lost channels, startup errors, actual close ordering, stderr draining, child-code mismatches, heap/resource limits, cooperative control at receipt/ZIP boundaries, abnormal parent death and offline recovery. Include real Windows/native and Docker signal behavior, queue draining and API/browser responsiveness. None of these new paths has been invoked as a functional test in this increment. See the [implementation record](../research/initial-computation-implementation-2026-11-06.md).
