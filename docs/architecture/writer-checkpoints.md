# Retained report and evidence-writer sections

Unreleased implementation after finalized **1.145.0**. New API jobs carry `writerProtocol: "sodpub-evidence-writers-1"` alongside preparation, completion and finalization markers. Actual report preparation and the seven [evidence writers](pipeline-artifact-writers.md) now commit separately. The ordinary serial API owner and explicit retry/resume rules still apply; no extra worker subscription, distributed lease, automatic failed-job replay or publication action is introduced.

## Real boundaries

The three [sealed completion handoffs](staged-completion.md) finish before writer capture begins. The next ordered prefix is:

1. Validation exports and HTML/PDF reports (`reports`). Retain the original report context and the original evidence-generation start point.
2. Review/schema evidence (`core`).
3. Privacy and release preparation (`privacyRelease`).
4. Governance and authorization (`governance`).
5. Research/orchestration artifacts and source metrics (`researchOrchestration`).
6. Architecture contracts (`architecture`).
7. Workbench/operations contracts (`workbenchOperations`).
8. Integration, evidence manifest and distribution artifacts (`integrationDistribution`).

Only a complete, validated ordered prefix can be skipped. A group that wrote files but did not commit its receipt runs again. Its loose files are not adopted as success. Following a complete prefix, [finalization](pipeline-finalization.md) still commits the complete generated tree/result, closes the working ZIP and separately preserves the first ZIP. Its generation receipt additionally pins the final writer head. The eight report/writer sections are internal parts of the existing report broker task, not eight additional BPMN activities.

## Files, contexts and binding

```text
<jobId>/writer-stages/state.json             # intent and ordered receipt chain
<jobId>/writer-stages/<step>.json            # original JSON return context
<jobId>/writer-stages/<step>-00000.bin        # original bytes of first sorted output
<jobId>/writer-stages/<step>-00001.bin        # original bytes of next output
<jobId>/sodpub-output/provenance/writer-checkpoints.json
                                               # bounded observation in the first package
```

Every receipt binds the complete preceding computation head, its binding (source, implementation, coordinator, exact submitted review and preparation), the parent writer receipt, original context proof, sorted output proofs, directories and original producer attempt/intent/time. The API separately retains its last observed prefix as a minimum anchor. Deleted/changed observed receipts, mismatched originals and removed managed markers are refused. Hashes are local checksums, not signatures or trusted timestamps.

Retained contexts contain the return values required by later writers. Runtime `input` and callbacks are not serialized; continuation attaches the current owned input. The repository root returned by privacy preparation is also excluded from its snapshot and derived from the current source module before use. This preserves original data while avoiding a historical absolute repository path as an instruction to a later reader.

An explicitly scoped `AsyncLocalStorage` collector records successful writes through the actual JSON, text, CSV, PDF and ZIP helpers, including their nested evidence writers. Outside this scope the helpers retain ordinary behavior. Capture checks containment and existing path types, records ensured directories and rejects an attempt to overwrite a file owned by an earlier committed writer. The current source writers use separate output paths across sections; repeated writes inside one section retain its final bytes. The mutable root `checksums-sha256.txt` belongs to finalization and is excluded from writer receipts. No arbitrary file discovered in a directory scan is turned into a writer output.

After a successful producer returns, the owner writes its bounded JSON context, copies and flushes every recorded original file, verifies source/copy byte proofs, and commits the receipt through atomic JSON replacement. Only then does it publish a `writer-commit` observation and apply a late cooperative stop. A reused section emits `writer-reuse`; it does not invent a fresh original group execution or original report timestamp. If a stop occurs after commit but before a group-completed callback, the receipt remains the authority for that section.

Before reuse, every committed original/context and working counterpart is verified. Missing or modified committed files require exact restoration or a new job; there is no automatic repair. An interrupted uncommitted section may overwrite only its own fixed uncommitted snapshot slots when actually rerun. Unreferenced private slots from an interrupted attempt are not adopted, and no recursive cleanup runs. Further quota/retention cleanup remains open; the committed-prefix limits below are not a whole-directory disk quota.

## Observation and package scope

`GET /api/jobs/:jobId/execution/writers` requires operator, steward or auditor access under the existing authentication policy and takes the job lock. It requires complete preceding computation and verifies the original ordered prefix without writing or replaying anything. Before the API accepts initial completion, it also checks current working counterparts. Afterward it checks originals independently of later metadata edits, as stated by `workingFilesVerified`. `currentImplementation` is an explicit comparison, not replay permission.

The bilingual workbench shows the cached section count and eight named sections, offers explicit inspection, cancellation and checked JSON export through the shared bounded stage panel. A missing receipt means no retained completion is displayed; it does not prove that no computation ever happened. Reads are bounded to 32 KiB, reject redirects, cancel obsolete job/account requests and use the existing 120-second deadline. Cancelling inspection does not cancel the processing job or necessarily stop a server read waiting for the job lock.

The generated evidence manifest conditionally includes `provenance/writer-checkpoints.json`. Finalization writes that compact observation after all writer receipts are complete and seals it in the generation inventory. The first dataset ZIP does not duplicate the potentially large private original files/contexts under `writer-stages`; those remain job-local operating evidence and are included in complete installation snapshots. A portable ZIP alone is not a full execution-recovery environment.

Old API jobs and CLI callers without the marker retain their earlier generation behavior. They are not migrated. Managed writer files beside an absent marker cannot silently select the legacy finalizer. Removing a receipt cannot turn an observed completed prefix into an empty one.

## Limits and remaining verification

The committed prefix permits at most 10,000 distinct output files, 4,096 distinct directories, 512 units per relative path and 2 GiB of original output bytes. Each original file is at most 512 MiB; each of eight JSON contexts is at most 128 MiB and the journal at most 8 MiB. File proofs use bounded streaming reads and path/held-handle checks. Large files are copied without a base64 buffer. Prefix inspection/reuse rehashes originals and, where applicable, working files; it is not the cheap status poll or an independent monitoring daemon.

Build/type/OpenAPI and static source-path observations are documented in the [implementation record](../research/writer-checkpoint-implementation-2026-10-24.md). No functional, browser, CSV, broker, interruption/recovery, output-equivalence or power-loss tests were added or run for this increment. Those remain necessary before claiming verified restart behavior. Distributed ownership, independent broker traces, generic incident repair, process migration and broader preservation remain separate work.
