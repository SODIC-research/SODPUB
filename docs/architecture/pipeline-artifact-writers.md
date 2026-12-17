# Modular pipeline evidence generation

Later Unreleased [evidence profiles](evidence-profiles.md) keep these seven ordered groups but select dataset/full scope before processing. Lazy write factories skip excluded reference destinations before value construction. Group completion and actual captured file counts describe the selected scope; they do not assert that omitted full-profile references were produced. The extracted role registry/profile/readme/write helpers are included in selected source-size observations. Original extraction counts below are historical; current output equivalence and interruption behavior remain unverified.

Later Unreleased work adds [four sealed preparation steps](staged-preparation.md), [three completion handoffs](staged-completion.md) and [whole-generation/first-ZIP finalization](pipeline-finalization.md). For new managed intents, retry can reuse improvement, metadata and provenance before this writer facade, or the entire report/writer inventory after generation commits. New API jobs additionally opt into [individual report/writer receipts](writer-checkpoints.md), permitting verified prefix reuse before whole-generation commit. Unmarked retained jobs keep the earlier repeat behavior. The source-size and static-comparison figures below describe the original extraction, before these later changes.

Unreleased implementation after finalized 1.145.0. This replaces the large inline evidence-writing block with seven actual ordered writer modules, connects cooperative control points and exposes real group observations. It does not change the optional Zeebe adapter into eight independent workers. See the [implementation and compilation record](../research/pipeline-writer-implementation-2026-10-23.md) for the exact static evidence and deferred runtime work.

## Execution structure

The public core entry points remain `runInitialPipeline` and `completePipelineAfterReview`. Preparation, reviewed CSV computation, primary metadata/provenance/validation/report writing and checksum/ZIP closure remain under their existing owner. Completion first builds a typed internal computation context, then calls the evidence writers serially:

| Position | Module | Responsibility |
|---|---|---|
| 1 | `pipeline/writers/core.ts` | Review, schema and dataset evidence |
| 2 | `pipeline/writers/privacyRelease.ts` | Privacy, release preparation, deposit and supply-chain evidence |
| 3 | `pipeline/writers/governance.ts` | Governance, security, publication and authorization evidence |
| 4 | `pipeline/writers/researchOrchestration.ts` | Research/orchestration plans and selected source metrics |
| 5 | `pipeline/writers/architecture.ts` | Architecture, refactoring and router contracts |
| 6 | `pipeline/writers/workbenchOperations.ts` | Workbench, stewardship and operational contracts |
| 7 | `pipeline/writers/integrationDistribution.ts` | CI/documentation plans, schemas, manifest and connector artifacts |

Each module selects its required context fields with TypeScript and returns only outputs needed by later modules. Dependency types refer to earlier outputs; the runtime facade invokes the functions explicitly. There is no dynamic import, worker dispatch, remote request, distributed lease or concurrent mutation introduced by this extraction.

The facade shrank from 1,853 to 323 physical lines at extraction. The project still contains the moved implementation: 1,165 top-level statements were moved into the seven modules. Selected source-size observations now include all seven modules and the new progress helper so moving lines does not hide them from that inventory. The generated writer registry uses `sodpub-pipeline-artifact-writer-registry-2` and identifies the actual modules, evidence-only scope and unasserted functional verification. Older retained registries are not rewritten.

The repository-root URL used by source/notice collection was rebased by two directory levels for the moved module. Artifact destinations and operation ordering remain explicit. Group boundaries preserve cross-group data such as privacy assessments, publication gates, research inputs, source metrics and runtime-equivalence inputs through typed returned values.

## Control and observations

`InitialPipelineInput` accepts optional `onCheckpoint` and `artifactProgress` observer settings. The owning API enables group progress and passes its existing retained pause/cancel checkpoint. Writers await that callback at their entry and before each next batch of up to 32 original top-level statements. No audit record or journal write is invented for every file; the existing control path is consulted instead.

This improves control opportunities inside long evidence generation. It does not impose a maximum response time while an individual helper, filesystem call or nested ZIP operation is running. Control remains cooperative. A pause/cancellation can leave a private partial working tree. Resume/retry keeps the existing exact-input and implementation checks. Unmarked jobs repeat the section; opted-in new API jobs reuse only the verified committed report/writer prefix described in the checkpoint guide. No completed writer output is automatically adopted after a crash.

Group observations are opted in independently of the existing scientific run-log array. With `artifactProgress: true` and `onProgress`, each actually started/completed group emits one point observation using its declared `evidence-*` step and bounded `details.artifactGroup`:

```json
{
  "id": "architecture",
  "position": 5,
  "total": 7
}
```

The API retains the latest observation in its existing execution journal and records it through the existing audit callback. A start crosses the stop check first; a completed group's observation is retained before applying a late stop. A failed/interrupted group has no invented completion event. The existing final-package receipt still wins over a late stop after ZIP closure.

The workbench translates all seven group names and displays a checked **Package section 5 / 7** style ordinal. It is not a percentage of time, bytes or total computational cost. Existing callers that do not opt in retain their former observer scope and core run-log contents. The [checked process-event exporter](process-event-log.md) treats the new API callbacks as prospective point observations, with the same incomplete-history and non-independent measurement semantics as its other events.

## Scope and remaining work

The default queue and both real Zeebe adapter versions use these API-owned functions. [Version 2](eight-task-zeebe.md) now independently activates eight logical tasks; its report task invokes this writer facade after seven committed preparation/completion tasks. Version 1 keeps two sections for retained bindings. Individual report/writer checkpoints are now implemented for opted-in new API jobs, with tests deferred. Distributed ownership and verified original-model/output equivalence remain open. This source decomposition does not certify runtime, interruption or broker behavior.

No CSV transformation, approval, publication gate, portal operation or old package is intentionally rewritten by the extraction. Writer-registry content, selected source metrics and new opted-in API observations are explicit changes. Compilation and a static source comparison do not prove output equivalence, correct pause/resume behavior, artifact integrity or browser behavior; those checks remain deferred at the maintainer's request.
