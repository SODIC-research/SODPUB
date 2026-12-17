# Initial execution at orderly API shutdown

Unreleased source implementation, **6 November 2026**, after finalized **1.145.0**. The initial executor now observes API shutdown at its existing cooperative checkpoints. It retains a queued continuation boundary after active computation returns, instead of waiting intentionally for an entire CSV section to finish. New functional, IPC, control, recovery, broker, Windows and Docker behavior remains unverified until the **23–30 November** window.

## What changes

A later same-day [shared transport extraction](semantic-computation.md) keeps the original parent interruption instance and actual-close settlement around the initial adapter. Semantic calculations use a separate fixed entry and retain their parent handler/operation drains; the initial quiescence marker is not automatically a stop mechanism for those handlers. New shared-transport behavior remains unverified.

`createApp.close()` already stops HTTP/domain admission and asks producers to close before releasing the exclusive data-directory claim. The initial executor's `close()` sets its existing `closing` flag and stops further dispatch. Checkpoints now distinguish an orderly API shutdown from the existing explicit user pause/cancellation and computational errors.

1. Apply any retained user control through the original control lock. Its actor, rationale, epoch, request and paused/cancelled outcome remain authoritative.
2. If the API is closing and the current computation is eligible, throw an internal `ExecutionQuiesced`. It does not fabricate a user control request.
3. With the [private Node computation](initial-computation.md), the parent driver retains that original error, refuses the callback and waits for child close plus all pending lifecycle writes before returning it. Direct legacy core work must return through its existing awaited call.
4. The executor then retains `phase: queued` and a `sodpub-execution-quiescence-1` record, binding job, operation, original source, implementation, attempt and stop time. If this run started a child, the record references its exact request and the matching retained observation must be `exited`.
5. Persist the authoritative `shutdown.checkpoint` journal entry and attempt audit delivery through the existing best-effort audit wrapper before returning from the run. These are separate writes; an audit-delivery failure does not undo the journal. The queue/lock and later claim release retain their existing order. If the run's final journal persistence fails during closing, executor close rejects; application cleanup cannot report a clean ownership release.

The record is a retained return/close boundary, not independent process attestation, successful job completion, continuous liveness or filesystem durability. API status can expose it while queued. The normal job manifest can still say preparing/running because it describes the unfinished section; the execution journal is authoritative for the queued shutdown boundary. No global job phase, endpoint, queue, service, dependency, command or migration is introduced.

## Recovery budget and continuation

The existing `attempt` remains the actual number of starts in the current section or broker task. Optional `quiescedAttempts` counts only attempts that reached the new orderly shutdown branch after an `attempt.started` journal write. If shutdown is observed before a new attempt begins, there is no credit; repeated stops of the same retained queued boundary cannot repeatedly credit that attempt.

The existing automatic limit uses:

```text
started attempts - confirmed orderly-stop credits >= 3
```

Absent credits mean zero, preserving historical crash-limit behavior. The same helper is used for startup recovery, the retained two-section Zeebe adapter and individual version-2 task activation. A new crash does not acquire a credit. Credits survive subsequent attempts and pending explicit controls, but reset with the existing new-section, new-task, explicit-retry and explicit-resume attempt resets. Actual attempt numbers are not decremented or hidden.

The quiescence marker itself is consumed when the next attempt starts, a user stop is applied, or the existing section/task/retry/resume reset occurs. Source/code/submission and all existing minimum receipt-anchor checks remain required. A changed implementation is not automatically migrated or granted replay permission. Previously committed preparation/completion/writer/generation receipts retain their original reuse contract; unfinished computation without a committed result can repeat.

Startup records `restart.quiescence` when the queued marker is present. Local work is scheduled through the existing serial queue; Zeebe work still awaits its original broker binding/activation. No independent child or broker writer receives mutation authority. Freshly queued work that never ran keeps its original recovery behavior.

## Error and package boundaries

Known failed progress in the current run does not trigger the new shutdown exception. The next explicit step start is again a stoppable boundary; subsequent checkpoints use this run's observed progress state. Historical progress from an earlier attempt does not suppress a new run's initial shutdown check. Existing user-control handling still has its original precedence. Computational errors retain the normal failure path rather than receiving an orderly-stop credit merely because the API is closing. Reaching the normal recovery limit clears the queued-only marker before publishing failure.

The existing final ZIP rule remains: a successfully closed package wins over a stop request that arrived too late. Completed packaging/finalization progress skips the cooperative shutdown check, and normal final package/hash/journal acceptance can finish. A shutdown request does not undo a finished package, complete later publication, invalidate approvals or manufacture a portal outcome.

If an active function never reaches another checkpoint, this source change cannot preempt it. The existing API deadline remains **30 seconds** by default (`SODPUB_SHUTDOWN_TIMEOUT_MS`); Compose's existing grace period remains separate. A deadline/OS/container termination can leave an orphan child and a retained ownership claim. A timed-out or failed shutdown is not clean quiescence. Stop all API instances, computation children, maintenance commands and restart policies before offline recovery; see [ownership](api-data-ownership.md). No forced kill, stale-claim removal or startup takeover is added.

Post-processing, publication, monitoring and tracked HTTP handlers keep their own existing drains. This increment applies to the initial CSV/review/package executor, not every operation in the installation.

## Retained evidence and workbench

The private job-root `execution.json` stores the marker and cumulative credit count. The original execution history/audit records distinguish `shutdown.checkpoint` and `restart.quiescence`. Subsequent pipeline contexts retain the actual attempt, optional orderly-stop count and corresponding control/lifecycle history without creating a user actor.

The existing execution response adds the optional record/count. The bilingual workbench shows the retained queued boundary only when its job/operation/attempt match, and displays orderly stops alongside the actual attempt count. History labels describe shutdown/restart explicitly. These are observations from the last retained state, not live process or deployment guarantees.

## Final-window acceptance still required

Exercise actual shutdown before attempt start, during CPU/I/O, before/after receipt commit, during callbacks and at ZIP close; compare original output/reuse and journal/audit ordering. Check multiple orderly stops, genuine crashes after credited stops, all three limit call sites, user pause/cancel priority, failed progress, section/task/retry/resume resets, rejected persistence, callback/channel failures and unknown child close. Cover native Windows, both Zeebe versions, Docker signals/deadlines, queued backlog, startup failures and offline recovery. No new marker, guard, credit calculation or shutdown-under-work path was executed as a product test in this increment. See the [implementation record](../research/execution-quiescence-implementation-2026-11-06.md).
