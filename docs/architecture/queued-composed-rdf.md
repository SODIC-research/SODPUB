# Queued RDF composition retention

**Later Unreleased extension:** [multi-anchor collections](rdf-multi-anchor-collections.md) and the [retained collection lifecycle](retained-rdf-collections.md) connect original packages to an independent installation library. Collection retention is a bounded explicit HTTP action; the shared queue remains at seven kinds.

**Current extension (Unreleased):** [Closed local RDF composition](closed-rdf-composition.md) expands explicit selections to twelve datasets and adds optional enforced local target inclusion. Earlier verification notes below describe the original increment.

[Portable revision collections](rdf-revision-collections.md) now preserve two to eight already retained revisions of one anchor, including their unchanged individual packages. This is separate from graph merging, current-source validation and publication approval.

Implemented in **1.144.2 / Unreleased** source on 2026-10-21. Functional, RDF, browser, filesystem, concurrency, performance and restart/recovery checks remain deferred. This connects [multi-dataset composition](composed-rdf.md) and its [historical snapshots](composed-rdf-retention.md) to the existing serial API queue as its seventh kind, `composed-rdf-retain`.

## Workbench workflow

1. Select two to twelve completed reviewed local datasets, inspect their joint composition and choose optional acyclicity/connectivity rules. Ambiguous subject ownership and failed rules block submission.
2. Enter actor/rationale and explicitly confirm the displayed selection and rules. The browser obtains a matching operation preview, including the exact displayed composition revision. Before POST it retains the normalized request with a new UUID in account-scoped tab session storage.
3. HTTP 202 means the operation was accepted; HTTP 200 reconciles the same existing request. Neither confirms a retained snapshot. Once acceptance is confirmed, the browser may leave while the owning API remains running.
4. Inspect **Background operations** for validation, writing, commit, verification and final outcome. The unified workflow provides direct composition/operations navigation. The global service dashboard shows the same retained operation and compact receipt reference independently of the selected dataset.
5. Inspect the historical outcome and its original producer. A reused revision retains its earlier actor/time/rationale. Use checked historical N-Quads, observation or receipt downloads from the completed operation or the composition history. These recheck stored integrity and do not assess today's source context or grant publication approval.

Selection edits, raw actor/rationale, confirmations, pending acceptance and file downloads participate in existing leave/job/account guards. Failed or unconfirmed acceptance preserves form inputs; a saved exact request, when present, is reconciled explicitly through Background operations. No request is retried automatically. Confirmation resets when the scope or actor/rationale changes, or controls become temporarily disabled.

The history remains a separate read path: it can be inspected while other editor drafts or retry reasons are unfinished, without applying them. Concurrent foreground HTTP work still uses the common busy guard. Historical reads never create a snapshot or resolve an interrupted operation.

## Exact input binding and execution

The ordinary whole-input revision still binds the anchor job's complete bounded work-output inventory, metadata draft revision, official profile lock, API/core/Node implementation fingerprint and reviewer identity policy. The new optional `composition` binding additionally contains:

- method version `sodpub-composed-rdf-1`;
- exact joint composition revision, which binds selected component model/evidence/target revisions and the joint report;
- N-Quads SHA-256, byte count and statement count;
- the sorted explicit selected job IDs, including the anchor;
- sorted selected sources plus directly required validation job IDs;
- the normalized joint policy, with disabled flags omitted.

The journal contains this compact observation and the outcome's compact receipt entry, never complete N-Quads, preview samples or CSV cell values. Normal operation retention limits remain 2,000 total records, 100 per anchor, 128 KiB per record and one pending operation per anchor. Snapshot limits remain 20 revisions/partial attempts per anchor, 16 MiB output and 256/512 KiB observation/receipt bounds. Snapshot capacity and complete file checks remain authoritative at execution.

Preview, submission preflight and execution each freshly prepare the composition under the existing outer ordered selected/direct-target lock boundary. Discover direct target histories, resolve the full bounded lock set, lock globally and recheck discovery before preparing components. During execution these locks span complete anchor reobservation, exact revision/code comparison, snapshot reuse/write and final verification. An internal already-locked commit entry point avoids nested metadata-lock acquisition. There is no source-only lock held while acquiring this full set.

Changed selection, component source/model/ontology/review/target context, graph rules, output, anchor files, profile lock, code or identity policy rejects obsolete intent before effects. A newly discovered target is locked/revalidated but cannot be admitted as an unbound current execution. Unselected graphs are still never copied. The optional closedLocalTargets policy enforces recursive local job inclusion at this boundary; it does not select or copy missing jobs automatically. No ontology inference or identifier rewriting is introduced.

Even when that revision is already retained, a *new queued execution* must pass current source and whole-input checks before verifying reuse. The older synchronous `POST /composed-rdf/exports` retains its original contract: it may reconcile an existing exact historical snapshot without today's sources. Same-operation-ID queue reconciliation also reads the retained journal without running source preparation again. These are three distinct actions.

Composition previews still compute synchronously in the API request, and the serial queue still consumes that API process's CPU and memory. It does not add a worker thread, second execution service, distributed lock or Zeebe task.

## Participating datasets and workflow status

Foreign pending dependencies now include both instance-RDF target jobs and composition participants. For a composition, every selected source/direct validation target except the anchor gets an entry naming the anchor, kind, operation UUID and pending phase. These entries derive from the complete retained store before history filtering/cursor pagination. They do not change own-job counters or create duplicate entries when a job is both selected and referenced.

Participant workbenches poll while dependencies are known and temporarily block conflicting edits. The workflow fast path reports downstream gates as unknown and directs to operations without waiting behind metadata locks. The anchor's own pending composition activates the existing metadata stage with composition navigation. Its latest compact outcome has a separate composition field; it is not another workflow stage or a CKAN/piveau readiness prerequisite.

Pending dependencies describe accepted intent, not reservations or leases before execution. Another authorized API client may change a participant before dispatch; final revision checks then reject the outdated operation. Idle workbenches require refresh to discover another client's newly queued work. Single-owner cooperating locks do not fence external filesystem changes.

## Outcome, audit and interruption

Progress records include `checking-input`, `composition-validating-models`, `effects-starting`, `composition-checking-snapshot`, `composition-writing-snapshot`, `composition-committing-snapshot`, `composition-verifying-snapshot`, or `composition-reusing-snapshot` for checked reuse. The result contains the original compact retained entry, `alreadyRetained`, and separate `auditRecorded` (`null` on reuse, otherwise a boolean). Parent `auditRecorded` continues to describe operation-completion audit delivery.

New files use the existing exclusive flushed partial-directory writes, complete precommit verification, rename commit and postcommit checks. The domain receipt format is unchanged; the operation links to its exact receipt SHA-256 rather than adding or rewriting producer fields. A new commit separately attempts `composed_rdf.retained` with the operation UUID. Reuse does not emit another snapshot-created event or replace the original receipt. Audit failure never regenerates files.

Snapshot commit, operation-journal transition, HTTP response and audit are separate commits. A crash may leave a partial attempt, a complete snapshot without successful operation completion, or completion without confirmed audit delivery. Restart marks queued/running records interrupted and never automatically dispatches them. Inspect composition history and original receipts before documenting the interruption or requesting new work. The original operation phase remains retained; history inspection never silently changes it to success.

Same-ID request reconciliation observes the original record without execution. A fresh retry uses a new operation UUID and current whole-input preview, and must preserve the old explicit selected job IDs and joint rules. Changed component evidence and validation dependencies can be accepted only through that fresh preview; intentionally changing the selection/rules requires a separate new operation. Possible prior effects require acknowledgement. Existing valid snapshots may be reused after current validation. Partial attempts are not adopted, resumed or deleted, and damaged committed revisions are never overwritten.

## API and compatibility

```text
GET /api/jobs/:jobId/operations/preview
  ?kind=composed-rdf-retain
  &composition=<URI-encoded JSON {jobIds:[...], policy?:{acyclic?:boolean,connected?:boolean}}>

POST /api/jobs/:jobId/operations
  { operationId, kind:"composed-rdf-retain", revision:<whole operation revision>,
    compositionRevision:<exact displayed composition revision>,
    composition:{jobIds:[...], policy:{...}},
    actor, rationale, confirmed:true, draftRevision?, retryOf?, acknowledgeUncertain? }
```

`composition` query JSON is at most 1,024 characters, requires 2–12 unique explicit jobs including the path job, and rejects unknown fields/rules. The server normalizes order and optional booleans. It is mandatory for this kind and rejected for other kinds; `graphPolicy` remains instance-RDF-only. Submission/reconciliation retain the same normalized selection and semantic revision. Standard steward/admin authorization, personal actor binding, request UUIDs and journal reconciliation apply.

The browser bounds operation preview/acceptance responses to 256 KiB and error bodies to 4 KiB. Optional caller cancellation spans preflight, intent retention and acceptance reads. Cancellation before sending prevents the POST; after sending, an unknown outcome keeps the saved intent for explicit reconciliation. It does not cancel server work.

Earlier six kinds omit the new optional binding entirely, preserving their input-revision serialization. Existing preview/generator/review/checkpoint/receipt formats, snapshot histories, per-kind rules and nine draft kinds remain unchanged. All components must be upgraded together: older readers do not understand seventh-kind journal records and can block store loading. Do not downgrade a data directory containing them without deliberate inspection.

Working ZIPs, dataset archives, approvals and CKAN/piveau contents are unaffected by composition retention. Multi-anchor collections and their retained lifecycle are now implemented separately. Further work includes composition portal policy, target scopes beyond twelve datasets, full source/environment preservation and broader functional/recovery verification. See the [implementation record](../research/queued-composed-rdf-implementation-2026-10-21.md) for the original increment and the linked follow-ups for their verification scope.


A portable single-composition ZIP with original receipts, checked browser downloads, local browser inspection and a read-only offline CLI is now implemented separately, with functional verification deferred. It does not include source files or the executable environment and grants no portal approval. See [package format and limits](composed-rdf-bundles.md).


[Recursive local dataset dependency planning](composed-rdf-dependencies.md) is now implemented separately, with functional verification deferred. It proposes complete bounded job scopes from accepted primary/child target histories and requires explicit application plus a new RDF preview. Planning alone does not enforce lasting closure, generate RDF or add approval. The separate [Unreleased closed-composition rule](closed-rdf-composition.md) now enforces complete local target inclusion at preview/download/retention execution for up to twelve explicit jobs.
