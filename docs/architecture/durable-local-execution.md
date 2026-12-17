# Durable local workflow execution

New API uploads now opt into [sealed preparation steps](staged-preparation.md): four actual core tasks with verified source/code/input-bound receipts and checked reuse of their committed prefix. [Completion handoffs](staged-completion.md) add separately stored improvement, metadata and provenance bound to the submitted review. [Pipeline finalization](pipeline-finalization.md) additionally commits the complete generated report/evidence inventory and preserves the exact first ZIP independently of later edits. Generation repeats only until its commit; archive closure can then continue separately. Legacy intents retain their earlier behavior. Runtime/recovery tests for these protocols remain deferred; older verification below does not cover them.

Unreleased extension: [modular evidence writers](pipeline-artifact-writers.md) add actual package-section observations and cooperative pause/cancel checkpoints within evidence generation. The API remains the single owner; group ordinals are not time progress. Individual groups still repeat if generation was interrupted before its whole-inventory commit. Runtime/output-equivalence tests for this extraction remain deferred.

The API now first acquires [exclusive data-directory ownership](api-data-ownership.md). A retained claim after a forced stop must be explicitly inspected/recovered with all API/maintenance processes stopped before startup can reach the execution recovery described below. A clean shutdown drains current work and releases its claim. This cooperating single-owner protocol and its runtime/recovery checks are separate from the original implementation record.

Implemented in prepared version 1.145.0. The [release checks](../research/release-verification-1.145.0-2026-10-21.md) cover ordinary asynchronous CSV work and API recreation. A later [controlled-interruption verification](../research/execution-recovery-verification-2026-10-21.md) covers checked analysis/completion restart, retained decisions, changed-input refusal, explicit retry and terminal-journal reconciliation on Windows and Linux. Arbitrary interruption timing, power-loss behavior and distributed execution remain separate.

The local API now owns a persistent execution queue for the two computational sections of the CSV workflow. The React client submits work, observes progress and records human decisions. Closing the browser does not cancel accepted work. The core pipeline remains shared with CLI and evaluation callers; those callers do not automatically use the API queue.

```mermaid
flowchart LR
  U[Upload CSV] --> I[Persist original and analysis intent]
  I --> Q[Serial local queue]
  Q --> A[Analyse and retain suggestions]
  A --> H[Human review]
  H --> D[Validate and persist decisions]
  D --> Q
  Q --> P[Apply decisions and create evidence ZIP]
  P --> C[Persist completion receipt]
  C --> M[Expose completed job]
  M --> E[Metadata and semantic workbench]
  E --> G[Existing privacy and publication gates]
  G --> T[CKAN or piveau publication]
```

The queue does not approve metadata, privacy, semantic mappings, package freeze or portal publication. A completed execution record refers to the **first CSV evidence package**. Later workbench/package/publication operations retain their own revisions and evidence.

## Ownership and persistence

Run **one API process per data directory**. The queue is serial, with one active pipeline at a time. The existing per-job metadata lock also serializes execution/review/retry operations inside that process. There is no distributed lease and no support for multiple API replicas writing the same directory. The Camunda worker does not execute these queue entries.

The existing persistent Docker data volume holds:

```text
data/<jobId>/
  manifest.json                 # existing public lifecycle view
  execution.json                # execution intent, checkpoints, bounded history
  review-submission.json        # validated decision submission
  sodpub-output/
    original/dataset.csv        # retained source
    provenance/suggestions.json
    provenance/csv-dialect.json
    provenance/bpmn-run-log-initial.json
    provenance/review-submission.json  # packaged copy of the submission
    ...
  sodpub-output.zip
```

Runtime journal and root submission are outside the ZIP. This avoids changing a completed package whenever a progress checkpoint is written. The submission copy inside the output tree is included in package checksums and the ZIP. It can contain edited target values and rationales, just like the existing review artifacts; it is not returned by the execution-status endpoint.

Journal and lifecycle writes use a flushed temporary file and same-directory rename. Readers do not observe partially written JSON. Temporary-file cleanup is attempted on write failure. This is not a guarantee against storage-device failure or filesystem-specific power-loss behavior. ZIP generation likewise writes a unique temporary archive, handles stream/archive errors and missing-file warnings, closes the writer and then renames it over the destination. Failed replacement retains the previous complete archive. This also protects later workbench package refreshes from exposing an archive while it is being written. Interrupted queue attempts remove only recognized coordinator/archive temporary files at fixed job-local locations before regenerating output. Other core output writes can still be interrupted; unfinished output is regenerated from the retained inputs before the job becomes completed.

The execution history retains the latest 100 transition events; the workbench displays the latest twelve. Progress stores the latest actual core step. Journal readers are bounded to 4 MiB and retained submissions to 32 MiB; submission size is checked before commitment, accounting for persisted JSON formatting rather than just the HTTP body size. The existing 10 MiB JSON request limit still applies. History is not an immutable event store or a complete PostgreSQL delivery log. The subsequent [retained operational audit](operational-audit-ledger.md) now persists existing audit calls locally before asynchronous PostgreSQL delivery, with checked replay receipts. Audit storage and execution are separate transactions; the execution journal remains authoritative for its own intent/decisions, and an audit-storage failure does not retroactively invalidate a completed package.

## Human review and input binding

Before accepting an individual or bulk review, the executor verifies that the job is awaiting review, validates decisions and checks the proposed CSV improvement, including edited-value rationale and target/header collisions. It then stores the decision submission and publishes the completion intent. A second submission cannot replace a committed completion intent.

Completion and retry verify:

- SHA-256 of the original CSV;
- exact title, description and retained CSV delimiter;
- SHA-256 of suggestions, CSV dialect and the initial analysis log;
- SHA-256 and schema of the saved review submission;
- the preparation's local implementation fingerprint.

The implementation fingerprint covers installed executable core JavaScript, the execution coordinator and its shared durable-JSON writer, the root package lockfile and the Node version. It excludes compiled test files and generated job data. It is a conservative replay guard, not a reproducible-build or dependency-installation attestation. Changing runtime code, the lockfile or Node can block continuation of an unfinished managed job; create a new job and review its fresh suggestions. Completed jobs and their later workbench operations are not replayed or invalidated by this check.

`SODPUB_AUTO_APPROVE=true` remains an explicitly configured alternative to human review. Its policy decisions are retained before completion, including existing rejections of timestamp reductions. Automatic mode stays labeled automatic in the review ledger. A restart does not silently enable this mode for a human-review job.

An older job awaiting review can be adopted when its required preparation files are available. The submission and hashes are bound at that point, with `legacyPreparation: true`; the original preparation's executable version cannot be reconstructed. Failed/running legacy jobs without a journal have no recoverable decision intent. The executor never guesses approval from partially generated output.

## Restart and retry

On API startup, queued/interrupted managed entries are scheduled in creation order. The persisted operation runs again from its beginning, rather than from an arbitrary halfway artifact. Source/preparation/decision checks happen under the same per-job lock before generation. Deterministic inputs are reused, but timestamps and generated ZIP bytes can change between attempts. Already completed jobs are never replayed.

There are at most three started attempts per operation/recovery cycle. Crashes during execution leave the last started attempt in the journal. Once the automatic limit is reached, the job becomes failed and requires an explicit retry. Ordinary pipeline/input failures do not loop automatically. A confirmed retry starts a fresh attempt cycle while retaining bounded previous history. Invalid or changed inputs still prevent retry.

The terminal journal is persisted after the ZIP closes and its hash is calculated, **before** the root manifest exposes completion. A restart between those writes verifies the package hash and repairs the lifecycle manifest without rerunning the pipeline. After root completion, later package edits are legitimate; the original execution hash remains a receipt of the first package.

Graceful shutdown stops consuming queued entries, waits for the current execution while the process remains alive, and leaves other entries persisted. The API's existing process shutdown deadline can interrupt a long current execution; it remains eligible for checked restart recovery. The subsequent [workflow-control increment](workflow-control.md) now provides retained cooperative pause/cancellation and checked resume. It does not forcibly interrupt an individual synchronous operation or add time-based stuck-worker termination.

Missing/damaged journals and filesystem failures appear in the executor overview. Managed failures show their error, last step and retry eligibility. Polling does not repeatedly hash large source files; eligibility is provisional until the retry request verifies all inputs.

## API and workbench

| Request | Behavior |
| --- | --- |
| `POST /api/jobs` | Retain source and execution intent. Default callers wait for review readiness (or explicitly configured automatic completion) and receive 201. |
| `POST /api/jobs` with `Prefer: respond-async` | Receive 201/preparing after intent persistence; analysis continues on the server. |
| `POST /api/jobs/:jobId/review` | Validate and retain decisions. Default callers wait for completion and receive 200 with `qualityAfter`. |
| Same review request with `Prefer: respond-async` | Receive 202 after commitment; packaging continues. |
| `GET /api/jobs/:jobId/execution` | Actual phase, step, attempt, queue position, decision count/receipt hash, bounded history and retry revision. No CSV cells or decision bodies. |
| `POST /api/jobs/:jobId/execution/retry` | Submit `{ "revision": "<current SHA-256>", "confirmed": true }`; eligible unchanged work is queued with 202. |
| `GET /api/execution` | Current active job, pending queue, implementation and recovery/storage issues. Operator/auditor role when API authentication is enabled. |

Upload requires operator/data-steward, review requires data-steward, and retry requires operator/data-steward; the existing admin role also applies. These reuse the current optional token and role-header model, not independent user authentication. Asynchronous responses expose the status URL in `Location`; `Preference-Applied` acknowledges asynchronous handling. A 202 is an execution acknowledgment, not publication approval or completed output.

The workbench requests asynchronous handling, polls real progress, remembers the selected job ID locally and offers explicit retry. Its coarse phase indicator ends at initial packaging: awaiting review does not mark review complete, a failed run does not show successful completion, and initial packaging does not mark freeze as complete. It is not a duration estimate. The service dashboard additionally shows local queue/active-job information and an executor observation. An accepting queue is not proof that a dataset will succeed or that a portal is reachable. Executor recovery/storage issues are distinct from an ordinary failed dataset; inspect individual job status for the latter.

## Retained operator control

The [workflow-control guide](workflow-control.md) describes pause/resume/cancellation, separate intent/control revisions, checkpoint semantics, stopped-state recovery, late completion and exact broker cancellation observations. One API process remains the owner; controls apply to initial processing, preserve files and do not roll back publication. Concurrent control can make a default synchronous review return 202 with a stopped manifest instead of a completed quality result.

## Remaining architectural work

- Verify the optional [two-section Zeebe adapter](zeebe-execution.md) and the source-implemented [eight-task adapter](eight-task-zeebe.md), which call actual API-owned processing and retained review continuation. Distributed ownership and observed broker recovery/equivalence remain open; local recovery does not establish them.
- Introduce distributed ownership before scaling API replicas or moving execution to separate workers.
- Extend the controlled restart/retry/shutdown checks to repeated-crash limits, damaged journals, compatibility changes, control races and additional interruption boundaries.
- Extend ordinary retained-audit/database outage coverage to interrupted delivery, destination changes and exhaustive replay. Stronger transactions across domain artifacts and operational audit remain separate architectural work.
- Verify existing live portal publication and deployment conditions separately. This queue never automatically republishes a job after restart.
