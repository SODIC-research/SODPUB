# Retained CKAN and piveau publication operations

Implemented under **1.144.2 / Unreleased**, extending the existing [post-processing coordinator](local-post-processing.md). Functional, browser, concurrency, filesystem, restart and live-portal verification remains deferred. The implementation was compiled; it has not been exercised against a running API or portal in this increment.

## One operator workflow

The workbench now uses the same retained API queue for metadata validation, working-package rebuilding, CKAN transfer, piveau transfer, [archival creation](queued-archival-operations.md) and [instance RDF export](queued-rdf-operations.md). Closing the page after confirmed acceptance does not withdraw an accepted operation. The API must remain running. The queue is serial across jobs, with at most one queued/running post-processing operation per job; long connector requests can delay other queued work.

1. Finish CSV review, semantic/metadata edits, current official validation and required role approvals.
2. Open the actual target preview, inspect its destination/payload and supply an actor and rationale. Personal mode fixes the actor to the authenticated account.
3. Confirm the transfer. The browser requests an operation preview, verifies that its target revision matches the displayed portal preview, retains the exact request locally and submits it.
4. HTTP 202 means **accepted for execution**, not published. Inspect **Background operations / Hintergrundaufgaben** for progress and the separate connector outcome. HTTP 200 reconciles an existing request and never repeats that operation.
5. Use the existing portal history/status/comparison facilities for additional evidence. A returned local outcome does not independently establish current portal contents.

The [unified workflow](publication-workflow.md) shows the latest retained operation per target, or an older still-uninspected uncertain attempt. It distinguishes operation phase, connector outcome, inspection requirement and whether the current target preflight still matches that attempt. This comparison is local, not a comparison with remote contents. While a post-processing operation is pending, the workflow returns activity without waiting behind its job lock; dependent gates are explicitly unknown. The operation observation has its own timestamp and is not an atomic distributed snapshot with the metadata read.

The service dashboard also provides an independent [cross-dataset operation view](service-status-dashboard.md#retained-operations-across-datasets). Its server-side inspection filter covers the complete retained store before paging, so an old unknown portal outcome is not hidden by the newest 100 requests. This view is read-only; use the exact job's Background operations for controls and inspection. Counters and pages are current observations, not a frozen multi-page snapshot.

Submission and control notes participate in the workbench's unsaved-change guards. Accepted server work itself does not prevent navigation. An unconfirmed submission retains its exact request for explicit reconciliation; the browser never automatically repeats it.

## Bound request and real execution

Use `POST /api/jobs/:jobId/operations` with `kind=ckan-publication` or `kind=piveau-publication`. The common request fields remain `operationId`, `kind`, `revision`, `actor`, `rationale` and `confirmed=true`. Portal kinds additionally require `publicationRevision`, the exact target-preflight revision. The workbench also supplies `draftRevision`. See the generated [OpenAPI contract](../api/openapi.json).

The whole-input revision binds the bounded output inventory, metadata draft, profile lock, API/core implementation fingerprint, identity policy and target/preflight revision. The journal retains this observation and the normalized request intent, not credentials or a copied payload. Execution reacquires the cooperating job lock and recomputes the binding/readiness before effects. Changes reject execution rather than silently publishing a different state.

Portal configuration is observed through the existing connector preflight. Keys remain runtime configuration; they are not persisted in an operation request. Restart after changing implementation/configuration. Acceptance authorizes execution within the current API lifetime, including after a submitting account's later key revocation; revocation blocks new requests, not already accepted work. An authorized operator can withdraw a still-queued operation. Restart interrupts accepted work instead of silently restoring that authorization.

The existing publishers perform the actual work through internal already-locked entry points. CKAN retains its dataset ownership/resource checks and create/patch/upload behavior. Piveau retains its approved RDF PUT to an existing catalogue, requiring externally hosted distribution data. No piveau Store upload, remote rollback, automatic catalogue creation or search-index confirmation is added.

The queued operation UUID is also the connector attempt UUID. Once created, connector files are retained at:

```text
sodpub-output/connectors/ckan-publications/<operationId>/
sodpub-output/connectors/piveau-publications/<operationId>/
```

Attempt directories are created exclusively. They may not exist if checking/preparation failed earlier. Connector attempt evidence makes the mutable working package stale through the existing publisher behavior; retained archival versions are not rewritten. The operational journal remains outside scientific output at `<dataDir>/.operations/<operationId>.json`.

## Local effects, remote effects and outcomes

The existing `effects-starting` checkpoint means local artifact changes may follow. A separate `remote-effects-starting` checkpoint persists `remoteEffects=possible` before the first mutating remote request. CKAN's preliminary `package_show` is read-only and precedes that checkpoint. If persisting the checkpoint fails, the callback does not return and the publisher does not start that remote mutation.

This ordering conservatively records possible remote effects; it does not prove that a request was sent or applied. Domain artifacts, operation records, audit events and remote actions are separate commits. A crash after a remote success but before retained completion remains uncertain. There is no exactly-once remote transaction.

| Retained observation | Meaning and next action |
| --- | --- |
| CKAN `succeeded` / `completed` | Selected dataset and resource actions returned successfully. Later remote changes or current contents are not independently checked. |
| Piveau `succeeded` / `accepted` | The connector observed HTTP acceptance (including its existing 304 handling). Indexing and current portal contents remain separate. |
| Piveau `succeeded` / `rejected` | Execution returned a known rejection. Inspect its HTTP status/configuration and explicitly prepare a new attempt if appropriate. Mandatory unknown-outcome inspection is not imposed. |
| Piveau `succeeded` / `uncertain` | Execution returned an unknown transfer outcome. Explicit inspection is required before another queued transfer to this job/target. |
| `failed` or `interrupted`, `remoteEffects=possible` | The portal may have changed. Explicit inspection is required before another queued transfer to this job/target. |
| Failure/interruption with `remoteEffects=not-started` | No mutating connector request crossed the retained checkpoint. Local artifacts may still have changed; normal interruption inspection/new-attempt controls remain available. |

The service monitor reports unknown portal outcomes separately from uninspected interruptions. These counts can overlap. A known piveau rejection remains visible in job history but is not itself an unknown-outcome monitor incident.

## Inspection and a new attempt

For an unknown remote outcome, inspect the portal and retained connector evidence before using **Record portal attempt inspection**. `POST /api/jobs/:jobId/operations/:operationId/acknowledge` requires the exact current journal-state revision, actor/rationale and `confirmed=true`. It records `publicationInspection`; an interrupted attempt also receives its interruption acknowledgement.

Inspection never contacts or changes the portal, changes the original phase/outcome, declares success or retries work. It records the operator's observation with optional authenticated account evidence. It removes this attempt's barrier for new queued transfers to the same job/target. Local metadata/package repair and the other portal remain possible, subject to ordinary readiness and one-pending-operation rules.

An explicit retry uses a new operation UUID, current preview and `retryOf` pointing to a failed/interrupted attempt or a returned rejected/uncertain piveau attempt of the same job/kind. Every publication retry requires `acknowledgeUncertain=true`. This flag does not replace the separate unknown-outcome inspection. The workbench's retry confirmation requests a new execution for the current state; it does not promise to reproduce the original bytes. A successful later attempt does not relabel or acknowledge an older attempt.

Startup converts checked queued/running records to `interrupted` without replay, preserving the remote-effects checkpoint. Inspect a retained [API ownership claim](api-data-ownership.md) offline before startup when the previous owner stopped without clean release. Ownership recovery does not retry portal work.

## Compatibility and limits

Upgrade API/core/frontend together. Existing metadata-validation/package-refresh records retain their original input-hash shape when no publication binding is present. Older implementations do not understand the new portal kinds and must not be used to reopen an operation store containing them; restore a compatible implementation instead of deleting journals.

Legacy synchronous CKAN/piveau publication APIs remain available under their original contracts. They do not acquire queued request-ID reconciliation or the queue's unknown-outcome inspection barrier merely because the workbench now uses queued publication. Other clients must deliberately choose the operation endpoints for these guarantees. Cooperating job locks serialize local execution; they do not establish remote fencing or prevent an external writer.

The existing queue retention bounds, store-failure behavior, role rules, optional personal identity policy and separate audit commits apply to all six kinds. It remains one local API queue, without distributed workers, running-operation cancellation, automatic retry, expiry or journal purge. Build success does not establish runtime correctness or remote interoperability. See the [implementation and deferred verification record](../research/queued-portal-publication-implementation-2026-10-20.md).
