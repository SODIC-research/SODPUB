# Sealed completion handoffs

**Later Unreleased process boundary (6 November 2026):** new managed intents run the computation described below in an [API-owned private Node child](initial-computation.md). Queue/job ownership, acknowledged receipt/control validation and terminal acceptance remain in the API until actual child close. Local sections and individual version-2 Zeebe activations use the same boundary; historical/explicit legacy paths remain distinct. This later source change is not covered by older runtime results. New IPC/process/control/recovery/Node/Docker behavior remains unverified.

Later Unreleased [pipeline finalization](pipeline-finalization.md) now commits the complete report/evidence inventory and preserves the first ZIP separately. After that generation commit, retry can skip the report/writer section. The three task handoffs below remain unchanged. [Individual report/writer checkpoints](writer-checkpoints.md) now commit an ordered reports-plus-seven-writer prefix for opted-in new API jobs, while [version 2](eight-task-zeebe.md) separately activates the logical core tasks. Runtime verification remains deferred.

Unreleased source implementation after finalized 1.145.0. New API intents connect [sealed preparation](staged-preparation.md), the retained human/automatic review submission and three checked completion handoffs. Validation/report writing and the seven evidence writers form a generation section; opted-in writer checkpoints preserve individual committed groups, and the separate finalizer commits the full inventory before initial ZIP closure. Compilation and static source comparison are separate from deferred functional, browser, corruption, concurrency and interruption verification.

## Computation and ownership

`pipeline/completion.ts` contains four actual computation functions. They preserve the original computational statement order through explicit typed contexts:

| Function | Actual responsibility | Persistent handoff |
|---|---|---|
| `runImprovementTask` | Parse original CSV with retained dialect, compute original profile/validation, validate/apply submitted decisions, write improved CSV and review ledger | `improve` |
| `runMetadataTask` | Profile improved CSV, generate/validate initial DCAT, create CSVW and initial preview/dictionary/metadata-stewardship files | `metadata` |
| `runProvenanceTask` | Write PROV-O, reviewed decisions and changeset | `provenance` |
| `runReportTask` | Write validation/validator artifacts and HTML/PDF; return the evidence-writer context | The opted-in pipeline facade commits its result as `reports` through the separate writer-checkpoint session; legacy calls retain their unsealed behavior |

The facade then invokes the existing seven evidence writers, writes execution context/checksums and closes the ZIP. `runCompletionStep` executes one of the first three tasks or reuses its committed result; `runStagedCompletionArtifacts` drives their ordered prefix and invokes report writing. Ordinary `completePipelineAfterReview` selects this path only when its managed protocol is supplied. Existing CLI and legacy API intents keep the same computational sequence without automatically acquiring checkpoint files.

```mermaid
flowchart LR
  P[Four sealed preparation tasks] --> R[Retained review submission]
  R --> I[Improve and commit]
  I --> M[Metadata and commit]
  M --> V[Provenance and commit]
  V --> W[Validation and reports]
  W --> E[Seven evidence writers]
  E --> Z[Checksum and ZIP closure]
  Z --> A[API terminal receipt]
```

All computation remains serialized under the API's job mutation lock and exclusive installation ownership, including delegated child work. The later [version-2 Zeebe adapter](eight-task-zeebe.md) activates eight individual tasks; retained version-1 bindings keep `prepare` and `complete`. Remote mutation authority and distributed fencing are not introduced. Direct core callers must provide equivalent exclusive ownership and checked execution inputs; the exported functions are not new unauthenticated execution endpoints.

## Binding and original bytes

New API intents carry `completionProtocol: "sodpub-completion-stages-1"`. The binding includes original source/code/coordinator, the complete preparation head and binding, exact retained submission SHA-256, normalized submitted decision content, review mode, retained dialect and **initial job title/description**. Attempts and event times remain producer observations rather than inputs that invalidate an otherwise exact retry.

The fixed layout is:

```text
provenance/completion-stages/state.json
provenance/completion-stages/improve.json
provenance/completion-stages/metadata.json
provenance/completion-stages/provenance.json
```

Each value contains the typed handoff data, original point-event log and exact original output bytes encoded as base64. A fixed source-owned vocabulary names 2 improvement, 29 metadata and 3 provenance files. Paths from persisted receipts are never used as arbitrary filesystem destinations. Original bytes are retained independently because later approved workbench operations can legitimately rewrite live metadata and stewardship files.

Each ordered receipt binds its input hash, parent receipt, exact snapshot hash/length, all output hashes/lengths, original task events, coordinator/attempt/intent epoch and completion observation. Before reuse, the controller verifies every committed snapshot and original embedded byte sequence; for an unfinished initial job it also verifies every corresponding working file. Source and complete preparation are rechecked. The API retains its own monotonic receipt head as a minimum anchor, which the core checks before computation and writes; the driver also pins its full observed prefix again before handing it to reports.

The journal is initialized before the first task writes output. Publication uses flushed atomic JSON replacement. A receipt commits only after the task outputs and its snapshot are available. A partially written, uncommitted task can be recomputed after an authorized retry; existing files do not become committed merely because they look valid. Missing/damaged journals or changed sealed bytes require exact restoration or a new job. Missing execution intents or removed protocol markers beside managed evidence cannot downgrade the job to legacy execution. Local checksums and exclusive ownership are application controls, not signatures or independent execution attestation.

## Retry, controls and package boundary

Existing revision-bound retry/resume and cooperative pause/cancel controls remain authoritative. A new attempt reuses the checked committed prefix and computes only the next missing task. Completed computations stopped before commit are recomputed. Producer events and attempts remain original when a receipt is reused; `completion-reuse` records that observation without inventing repeated transformation events. A fresh commit emits `completion-commit`.

Only exact `<declared checkpoint filename>.<UUIDv4>.tmp` regular files are candidates for cleanup during owned execution. Inspection removes nothing. There is no recursive cleanup, deletion of sealed results or adoption of temporary bytes.

After the three handoffs, validation/reports and evidence writers can still repeat if they were interrupted before the separate whole-generation commit. Their individual groups are not checkpointed. Once generation commits, the [finalizer](pipeline-finalization.md) can reuse it and perform only remaining archive closure, or reuse a checked original archive. Completion of this three-entry prefix therefore **does not mean the first package is ready**. The existing API terminal receipt and ZIP hash still decide initial package completion; later approvals, freeze and portal actions remain separate. Evidence manifests add the three values and receipt journal only for opted-in jobs. They are included in ordinary package checksums; legacy packages do not gain missing references. The finalized 1.145.0 source archive is unchanged.

## Inspection and workbench

The ordinary status response returns only a cached bounded `completionObservation`; polling does not hash CSVs or expose source/review payloads. The shared bilingual stage panel offers an explicit inspection, request cancellation and checked JSON export:

```text
GET /api/jobs/:jobId/execution/completion
```

The route requires operator, data-steward or auditor access under the existing role policy, with the usual admin access. It takes the job lock and returns an ordered-prefix observation plus a comparison with current API code. Before initial completion is accepted, `workingFilesVerified: true` means current counterparts were also checked. After the terminal receipt, `workingFilesVerified: false` means original sealed bytes were checked; current editable files are outside this historical inspection. This distinction prevents legitimate later metadata edits from invalidating original evidence or being silently described as verified current data. Missing managed completion/before-review/legacy jobs return conflict. Historical integrity does not authorize replay with different code.

The browser checks protocol, exact job, ordered steps, one receipt hash per step, head/count agreement and the code flag. It bounds streamed inspection JSON to 32 KiB, uses a 120-second client timeout and cancels obsolete job/account/API requests. Waiting for a running job lock can delay inspection. Cancelling the HTTP request stops the browser wait; it does not cancel the processing job. Inspection writes no intent, domain output or receipt and approves nothing.

## Limits and verification still open

- Journal: 256 KiB of exact serialized JSON.
- Each source/output and each complete handoff JSON: 128 MiB. Repeated context and base64 add size; the source ceiling is not a promise that every source of that size fits a handoff. Oversized values are refused without truncation.
- Exactly three stored completion handoffs and 34 original output files. Four actual computation functions precede the writer facade.
- Original point observations may span several attempts; they do not measure full task duration, reviewer effort or independent broker history.

All four workspaces compile/type-check and the generated OpenAPI describes both inspection protocols. Static comparison confirms the original 103 computational statements and review-decision implementation moved unchanged in order, excluding explicit typed context bindings/returns. This does not prove serializable-context or runtime/output equivalence. Fresh/reused/partly committed paths, all stop/commit boundaries, malformed or changed source/review/code/snapshots, working-file changes, post-completion metadata edits, size limits, auth/cancellation and both coordinator modes still require dedicated verification. See the [dated implementation record](../research/staged-preparation-implementation-2026-10-23.md).
