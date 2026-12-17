# Eight-task Zeebe execution adapter

**Later Unreleased process boundary (6 November 2026):** new managed intents run the computation described below in an [API-owned private Node child](initial-computation.md). Queue/job ownership, acknowledged receipt/control validation and terminal acceptance remain in the API until actual child close. Local sections and individual version-2 Zeebe activations use the same boundary; historical/explicit legacy paths remain distinct. This later source change is not covered by older runtime results. New IPC/process/control/recovery/Node/Docker behavior remains unverified.

Unreleased source implementation after finalized 1.145.0. New API jobs created with `SODPUB_EXECUTION_ENGINE=zeebe` now use a versioned process with **eight separately activated broker tasks**. Each activation invokes its actual core computation through the existing single-owner API queue. This delivers source-level task decomposition; broker/runtime, browser, interruption and equivalence verification remains deferred. It does not introduce distributed mutation ownership or claim independent process-history evidence.

## Process and actual computation

`infra/bpmn/sodpub-execution-stages.bpmn` defines `sodpub_reviewed_pipeline_v2`. The worker deploys it alongside the retained version-1 model and subscribes to all eight `sodpub.pipeline.<task>.v2` types. Contract mode remains disconnected from Zeebe. The real adapter does not use the older simulation/dispatch-plan helpers as computation.

| Task | Actual core work | API ready receipt |
|---|---|---|
| `precheck` | `runPreparationStep(..., 'precheck')` | Preparation receipt 1 |
| `profile` | `runPreparationStep(..., 'profile')` | Preparation receipt 2 |
| `validate` | `runPreparationStep(..., 'validate')` | Preparation receipt 3 |
| `suggest` | `runPreparationStep(..., 'suggest')`, then projections/return values from the four complete receipts | Preparation receipt 4 plus retained review-boundary bookkeeping |
| `improve` | `runCompletionStep(..., 'improve')` | Completion receipt 1 |
| `metadata` | `runCompletionStep(..., 'metadata')` | Completion receipt 2 |
| `provenance` | `runCompletionStep(..., 'provenance')` | Completion receipt 3 |
| `report` | Report/evidence/finalization facade, requiring all previous task receipts | First-package finalization receipt and initial ZIP SHA-256 |

Preparation performs its actual CSV/quality/suggestion algorithms; completion uses the [typed computation functions](staged-completion.md). In particular, improvement also retains the original profiling/validation context needed by downstream work, and metadata includes initial validation and stewardship artifacts. This is not a claim that each logical task contains only one helper. Report can verify/reuse earlier contexts but cannot compute a missing predecessor: the complete prefix is required and supplied as a minimum anchor before invoking the facade.

```mermaid
flowchart LR
  P[precheck] --> F[profile] --> V[validate] --> S[suggest]
  S --> R[Wait for retained review message]
  R --> I[improve] --> M[metadata] --> O[provenance] --> E[report and initial ZIP]
```

The review event is correlated with job UUID plus the private process token. Human review remains in the workbench. Automatic mode seals its policy decisions before continuing. New versioned message names are `sodpub.pipeline.start.v2` and `sodpub.pipeline.reviewed.v2`. The original eight-task target model `infra/bpmn/sodpub.bpmn` remains a separate reference; exact model/output equivalence and suitability as a study condition are not inferred from this adapter.

## Binding and ordering

New execution bindings use `protocol: "sodpub-zeebe-2"`. The private execution journal stores one process instance key, an ordered prefix of exact per-task job keys, ready receipt hashes, optional worker acknowledgement observations and the most recently bound task. Keys remain decimal strings, checked against signed 64-bit bounds. Task keys must be unique, cannot be rebound, and a successor cannot bind before its predecessor has a retained result. All readiness hashes must match the separately retained core observations; core prefixes cannot exceed individually bound tasks. No API message accepts source paths, arbitrary outputs or CSV values from the broker.

The first activation can bind only `precheck`; subsequent tasks must match the versioned process, correlation token, order and fixed key. Acknowledgement reports alone cannot create readiness. The worker calls broker completion only after an API `ready` response with the task-specific receipt; completion tasks also require the sealed review, and report requires the initial ZIP hash. It writes named task receipt variables back to Zeebe. The API separately retains the worker's post-acknowledgement report. Missing reports remain unknown. Successor binding requires the predecessor's result, not receipt of that acknowledgement report: a broker acknowledgement may succeed even when its subsequent HTTP observation is lost.

Per-task attempts reset when a new task binds. Three automatic computation/recovery attempts apply to the active task, not to the entire eight-task process. An ordinary successful task waiting for broker progression does not consume another attempt on API restart. A failed API state still requires the workbench's revision-bound explicit retry; broker redelivery alone never grants a new failed computation. Returning a completed preparation barrier to review after an explicit retry does not leave it queued behind a broker task that already completed.

All computation and data writes stay serialized under the same API data-directory ownership and per-job lock. Progress polling for a known activation reads the atomic journal without waiting for long-running computation. New binding/control reconciliation still takes the lock. An old queue ticket must leave before its successor can be scheduled. Pause/cancel remain cooperative API controls; a broker binding is not proof that a CPU task is currently running. Exact process cancellation keeps the existing retained request/NOT_FOUND semantics.

## Receipts and observations

The four [preparation receipts](staged-preparation.md), three [completion handoffs](staged-completion.md) and [initial finalization receipts](pipeline-finalization.md) remain the data-plane evidence. Broker tasks do not automatically adopt loose files or migrate old contexts. Committed results can be reused only after their ordinary source/code/input/file checks. Original producer events and attempts are preserved; operational reuse is observed separately.

Preparation context records all bound preparation task keys; final generation context records the bound task prefix including report. The legacy `prepareJobKey`/`completeJobKey` fields in version-2 context are only first-precheck/last-report key aliases. Version 2 does not use their legacy aggregate acknowledgement fields to stand for eight task acknowledgements. Public status includes a separate eight-entry list with null values for unbound/unknown observations; the bilingual workbench validates that complete ordered shape and displays binding, result hash and acknowledgement separately. Historical point observations are not time progress, measured reviewer effort, an independent broker trace or proof that the process reached its end event.

Automatic review recovery/resumption keeps the operation as preparation until the decisions are sealed. Suggestion readiness is committed with an automatic review intent where applicable. Lost preparation-view bookkeeping can be reconciled only from the already retained full prefix/decision barrier; it does not silently compute missing tasks or approve publication metadata.

## Compatibility and operation

The prior `sodpub_reviewed_pipeline_v1`, its two task types and v1 message names remain available for retained v1 bindings. Existing bindings are not migrated or rebound. Their old worker paths remain distinct. New jobs choose v2; local execution remains the default and continues using the same core algorithms without broker activation. Exact implementation guards still refuse replay with changed code. Upgrade API and worker from the same source increment; an old worker cannot execute the new task types. Neither a missing worker nor a mismatched version causes a silent switch to local processing.

Use the existing Camunda deployment settings: API `SODPUB_EXECUTION_ENGINE=zeebe`, worker `SODPUB_WORKER_MODE=zeebe`, configured `ZEEBE_ADDRESS`, worker API URL and the matching separate `SODPUB_WORKER_TOKEN`. No new secret, npm script, dependency or Compose profile is required. The worker does not mount API data. Both Dockerfiles copy the allowed infrastructure tree, including the new model; actual container/broker operation is unverified for this increment.

The conceptual pilot remains based on local orchestration. Selecting v2 as an experimental condition requires an explicit study protocol decision and actual verification, not just changing an environment variable.

## Still open

Runtime deployment/activation ordering, ordinary and automatic review, all source/output equivalence, redelivery/lost-response handling, per-task attempt limits, pause/resume/cancellation boundaries, queue-ticket races, retained-v1 compatibility and browser observations require dedicated checks. No such tests or live broker activation were run or added at the maintainer's request. Individual [report/writer checkpoints](writer-checkpoints.md) are now implemented for new API intents inside the report task, with tests deferred. Distributed fencing, generic incident repair, process migration and independently captured broker history remain future work. See the [implementation record](../research/eight-task-zeebe-implementation-2026-10-23.md).
