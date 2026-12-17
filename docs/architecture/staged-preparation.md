# Sealed preparation steps

**Later Unreleased process boundary (6 November 2026):** new managed intents run the computation described below in an [API-owned private Node child](initial-computation.md). Queue/job ownership, acknowledged receipt/control validation and terminal acceptance remain in the API until actual child close. Local sections and individual version-2 Zeebe activations use the same boundary; historical/explicit legacy paths remain distinct. This later source change is not covered by older runtime results. New IPC/process/control/recovery/Node/Docker behavior remains unverified.

Unreleased implementation after finalized 1.145.0. New API uploads use four individually callable core preparation tasks with checked persistent handoff. The local queue owns computation; the optional [version-2 Zeebe adapter](eight-task-zeebe.md) now activates these tasks separately, while retained version-1 bindings keep their coarse preparation activation. Distributed ownership and verified original-model equivalence remain separate. Functional, filesystem, browser and recovery verification remains deferred; see the [implementation record](../research/staged-preparation-implementation-2026-10-23.md).

## Actual tasks and ownership

`runPreparationStep` accepts exactly the next step or an already committed step from this ordered prefix:

| Step | Computation | Sealed outputs |
|---|---|---|
| `precheck` | Actual CSV pre-check | Pre-check snapshot and original CSV dialect record |
| `profile` | Actual column profiling | Profile snapshot |
| `validate` | Actual structural validation and quality-before calculation | Validation/quality snapshot |
| `suggest` | Actual suggestion generation | Suggestions, original preparation run log and initial execution context |

`runStagedPreparation` drives the four steps in order and restores the usual initial-pipeline return shape and legacy validation projections. Individual steps are exported core functions, not new unauthenticated HTTP execution routes. The owning API calls them under the same job mutation lock and exclusive data-directory ownership as its retained queue. Direct core callers must supply equivalent exclusive ownership and a checked execution context.

The API marks **new** execution intents with `preparationProtocol: "sodpub-preparation-stages-1"`. Older intents are not migrated, and ordinary `runInitialPipeline` remains available to existing CLI/evaluation callers. Version-2 Zeebe jobs now call one preparation task per activation; version 1 still drives all four inside its retained prepare section. `finishStagedPreparation` publishes projections/return values only from four complete receipts and cannot compute a missing earlier task. Runtime/broker/equivalence verification for this later decomposition remains open.

## Input and receipt binding

Preparation binds the exact job UUID, original source SHA-256, API implementation fingerprint, coordinator, actual CSV delimiter and initial job title/description. Source bytes are checked before parsing; committed results cannot be reused with changed interpretation, metadata or code. The existing API implementation fingerprint includes the compiled core, executor, relevant API companions, runtime version, lockfile and adapter BPMN.

Each receipt includes that binding hash, step, prior receipt hash, exact output names/byte counts/hashes, original start/completion point observations and original coordinator/attempt/intent epoch. Its own SHA-256 binds the complete receipt body. The API also retains observed receipt hashes, so a previously observed prefix cannot be weakened, replaced or silently shortened when a later step is added. The core checks this minimum anchor before writes and pins its full observed prefix before returning. Missing execution journals or removed protocol markers beside managed stage evidence are refused rather than treated as legacy jobs.

The journal is initialized before the first task writes results. A receipt commits only after all of that step's outputs are written and hashed. Atomic JSON publication flushes a unique temporary file before replacement. A missing/damaged journal beside existing snapshots is refused; valid-looking files are not adopted as a committed result. Checksums and ownership are local application controls, not signatures or independent execution attestation.

Data lives under:

```text
provenance/preparation-stages/state.json
provenance/preparation-stages/precheck.json
provenance/preparation-stages/profile.json
provenance/preparation-stages/validation.json
```

The remaining immutable outputs retain their existing provenance paths. New API completion manifests identify all four additional files, and ordinary package checksum generation includes them. Legacy manifests without the protocol do not acquire references to missing stage files.

## Retry, pause and interrupted writes

Before reuse, the controller verifies the complete committed prefix and every sealed output file. Only the next uncommitted step can be computed. A partially written next-step output is not adopted; an explicitly authorized retry recomputes it. Changed sealed bytes, broken parent links, altered bindings or a missing previously observed prefix stop execution. Exact restoration or a new job is required; there is no automatic checkpoint repair.

Core control callbacks use the existing API pause/cancel checkpoints. A completed computation observation may precede a stop and an absent commit; that result is then recomputed on a later authorized run. If the receipt already committed, its exact result can be reused. A failed API job still requires the normal revision-bound explicit retry. Broker retry counts alone do not authorize new computation.

Known UUID temporary files for the declared preparation destinations can be removed by an owned execution before proceeding. No recursive directory cleanup, deletion of sealed results or adoption of temporary bytes occurs. Read-only inspection performs no such cleanup.

The legacy `quality-before.json`, methodology and initial validation report are projections rebuilt from sealed input when preparation completes. They are deliberately not treated as immutable preparation inputs because later completion can rewrite them. Before review submission and initial package completion, the API rechecks the sealed preparation in addition to its existing source, suggestion/dialect/run-log and sealed-decision bindings.

## Observations and inspection

The ordinary status response includes a cached `preparationObservation`: checked ordered steps, per-receipt hashes, current head, original source/code binding and observation time. Polling does not rehash or parse a large CSV. The workbench labels this as a retained observation.

The explicit **Verify preparation evidence now** action calls:

```text
GET /api/jobs/:jobId/execution/preparation
```

Operator, data-steward or auditor access is required under the existing optional role policy; admin retains its normal access. The route takes the job lock, checks source and committed outputs and returns a bounded observation plus `currentImplementation`. A valid historical receipt can therefore be distinguished from authorization to execute with today's code. Managed legacy jobs without the protocol return conflict; a missing execution journal is unavailable.

The client checks job, schema, ordered prefix, receipt-head agreement, counts and the code-comparison flag. It bounds UTF-8 responses to 32 KiB while reading, cancels obsolete/account/job requests and supports cancelling a pending inspection and downloading the checked JSON observation. An active job can delay inspection until its lock is released. Cancelling the browser request does not cancel the processing job or authorize any replay. Inspection writes no domain file, receipt or execution intent.

Actual computation retains the original activity names. `preparation-commit` records a committed handoff; `preparation-reuse` records verification/reuse rather than fictitious recomputation. Reused receipts retain their original event times and producer attempts. The original run-log file and initial context are not rewritten after their commit. Input verification/parsing may happen outside task observations; neither these points nor mixed-attempt logs establish measured task duration, reviewer effort or complete independent business history.

## Limits and remaining scope

- Journal: 256 KiB of exact serialized JSON.
- Source and each checkpoint/output value: 128 MiB; oversized data is refused rather than truncated.
- Four exact steps and seven sealed output files; hashes use bounded file reads.
- Core execution remains API-owned and serialized. There is no distributed lease or independently queried broker trace.
- This protocol changes preparation reuse only. Separate [completion handoffs](staged-completion.md) preserve improvement, metadata and provenance; [finalization receipts](pipeline-finalization.md) now also preserve the full generated inventory and first ZIP for checked reuse. Individual writer commits remain open.

Further final-section handoffs, broker activation per original task, full eight-task equivalence, arbitrary power-loss behavior and live integration verification remain open. Compilation does not prove these guarantees at runtime; dedicated before/after, interruption, corruption, concurrency and browser checks are deferred at the maintainer's request.
