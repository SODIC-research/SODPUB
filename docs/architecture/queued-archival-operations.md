# Retained archival creation and explicit reconciliation

Implemented under **1.144.2 / Unreleased**. Functional, browser, concurrency, filesystem, interruption and recovery checks remain deferred. This extends the existing [post-processing coordinator](local-post-processing.md) and [versioned archive store](archival-releases.md); it does not create a new archive format or software release.

## From reviewed data to a retained version

The workbench now submits **archive-create** to the same serial API queue as metadata validation, [RDF export](queued-rdf-operations.md), working-package rebuilding and CKAN/piveau publication. The initial CSV coordinator remains separate. One post-processing operation runs at a time across this API's jobs, with at most one queued/running operation per job. Large copies, validation, ZIP construction or remote calls can delay later operations.

1. Finish CSV review, current validated metadata, required role approvals and individual dictionary review; rebuild the working package.
2. Open **Versioned evidence archives** and check the current candidate. This is a real filesystem/integrity preflight, not a cached readiness flag; it can take time before submission.
3. Supply actor/rationale and confirm the exact candidate. The browser requests a bound operation preview and retains the exact submission request before sending it.
4. HTTP 202 means **accepted**, not archived. HTTP 200 reconciles an existing operation without running it again. After confirmed acceptance the browser can leave; the API must remain running.
5. Inspect **Background operations** for copying, retained-copy validation, ZIP construction, final source checks, receipt writing and commit observations. The operation UUID is also the archive UUID.
6. Inspect the separate archive history and explicitly verify/download retained files, receipt or ZIP. The compact operation result is a historical observation, not a fresh integrity check of the archive today.

```mermaid
flowchart LR
  P[Reviewed candidate and exact input binding] --> Q[Retained serial operation]
  Q --> C[Copy and validate retained files]
  C --> Z[Build ZIP and check source again]
  Z --> R[Write complete receipt]
  R --> V[Rename to committed version]
  V --> O[Retain operation result and separate audit events]
  R -. explicit existing-attempt reconciliation .-> V
```

The unified workflow shows the latest retained archive operation separately from portal targets and offers direct archive navigation. While creation is pending, the package stage reports activity and dependent evidence is unknown, without waiting behind the archive's job lock. It never treats an archive as proof of remote publication, nor makes archives a new prerequisite for either portal. The [global dashboard](service-status-dashboard.md#retained-operations-across-datasets) includes the fifth operation kind in its existing pages/counters.

## Input, output and ownership

`POST /api/jobs/:jobId/operations` uses the common confirmed request plus `kind=archive-create` and **archivalRevision**, the exact displayed `/releases/preview` candidate revision. The workbench also supplies the metadata draft revision. The whole-input operation revision binds the bounded current output inventory, profile lock, implementation, identity policy and archive candidate. The candidate binds current metadata/role/dictionary evidence; readiness and retained capacity are checked again under the cooperating job lock before effects.

Internal already-locked archive entry points share that lock across input checking and actual creation, without nested locks. The existing source/copy inventories, fresh retained-directory assessment, ZIP checks, final source/approval checks and rename commit remain in force. Working files and older archives are not rewritten. Optional personal mode retains the accepting account observation; accepted work follows the existing current-API-lifetime authorization semantics. Restart interrupts pending operations instead of restoring that authorization or replaying creation.

The journal retains only a compact archive result: release ID, source candidate, exact receipt/ZIP hashes, ZIP byte count, file count, whether an existing version was reused and the separate domain audit-delivery observation. It does not embed a potentially large receipt, copied CSV cells, credentials or another archive ZIP. Existing store/operation bounds remain unchanged.

The archived directory/receipt, operational journal and audit commits are separate. `result.archive.auditRecorded` describes the `archive.created` / `archive.creation.replayed` event; the operation's outer `auditRecorded` describes its completion event. An audit failure does not roll back a committed archive or cause another creation. Failure to record a later operation step/result can leave an existing archive beside a failed/interrupted operation. Always inspect its shared UUID before requesting another version.

## Interruption, inspection and a new attempt

Startup marks checked queued/running operations interrupted without copying files or completing archive renames. Resolve any retained [API ownership claim](api-data-ownership.md) offline before startup when required. Clearing ownership is not archive reconciliation.

An interrupted archive operation keeps its accepted candidate, actor/rationale and archive UUID. The workbench can record inspection with the normal revision-bound interruption acknowledgement; this changes neither the phase nor domain outcome. A fresh retry uses a **new** operation/archive UUID and current preview. It may create another version even when the old one was committed before its completion response/journal update was lost. The archive-specific confirmation explains that distinction.

The workbench retains notes through preview changes and applies normal unsaved-change/busy guards. An unconfirmed submission uses the common account-scoped request reconciliation; repeating that operation request merely reads the retained operation. It does not rerun the archive builder, finish a pending receipt or silently start another version.

## Reconcile only an existing archive attempt

For failed/interrupted archive operations, **Verify and finish existing archive attempt** explicitly reuses the accepted archive UUID, candidate, actor and rationale through the existing protected archive endpoint:

```text
POST /api/jobs/:jobId/releases
{ releaseId, revision, actor, rationale, confirmed: true, reconcileOnly: true }
```

The server serializes this action under the job lock. It verifies an already committed version, or checks a complete prepared receipt, file inventory, assessment and ZIP before finalizing its pending-directory rename. It does not enter the new-copy, new-assessment or ZIP-construction path. A missing attempt returns 404 without starting a version; an incomplete pending attempt remains preserved and returns a conflict. Damaged or mismatched evidence is not replaced with working files.

This is an explicit potentially lengthy filesystem verification, not a background retry of computation. The original operation phase/result remains unchanged; an interruption acknowledgement is still a separate operator observation. Repeating this constrained action after a lost response can only verify/finalize the same existing attempt. There is no automatic retry. The successful endpoint audit includes `reconcileOnly=true` and the currently authenticated account; it remains separate from the historical operation journal.

Personal mode requires the original accepting account for this replay because its canonical actor must match the saved intent. The workbench disables this action for another account; server authorization and actor binding remain authoritative. Other authorized readers can still inspect archive history. Current key rotation of the same account preserves its actor identity. Local/shared modes retain asserted actor semantics.

## Compatibility and remaining work

The ordinary direct archive endpoint keeps its existing synchronous contract. Unconfirmed requests saved by the earlier workbench remain in an explicitly labelled compatibility section; new archive requests use the common operation journal and tab-local request copy. Ordinary direct requests without `reconcileOnly=true` can still create a new version when no earlier attempt exists, subject to current gates. Choose the constrained flag for existing-attempt recovery.

Upgrade core/API/frontend together. Existing metadata/package/portal input hashes retain their former shape when the optional archival binding is absent. Older implementations cannot read the new operation kind and must not reopen such journals. Archive formats and previously retained versions remain unchanged. Single-owner filesystem coordination, bounded retention, no automatic purge/replay, lack of distributed transactions and the existing ZIP-verification limits still apply. See the [implementation record](../research/queued-archival-implementation-2026-10-20.md) for completed builds and deferred runtime verification.
