# SODPUB architecture notes

[Queued archival creation](architecture/queued-archival-operations.md) closes the retained workflow from reviewed data through metadata/package/portal operations to a separate local archive version. The shared serial coordinator binds source and candidate, preserves account intent and progress, and references the unchanged archive receipt/store. Explicit existing-attempt reconciliation may only verify/finalize a complete retained attempt; it never starts a replacement computation or changes historical operation phases. Archive, journal and audit remain separate commits; runtime/recovery verification is deferred.

[Queued portal publication](architecture/queued-portal-publication.md) now joins metadata validation and working-package refresh in the retained serial API queue. Request/target bindings, actor/rationale evidence and separate local/remote checkpoints preserve accepted intent independently of the browser. Unknown remote outcomes require explicit inspection before another queued transfer to that job/target; neither inspection nor restart retries publication. Unified workflow observations include pending activity and retained outcomes without remote queries. Legacy synchronous publisher APIs retain their earlier contracts; runtime/recovery verification remains deferred.

The [cross-dataset operation monitor](architecture/service-status-dashboard.md#retained-operations-across-datasets) reads the same journal independently of service probes. Server-side pending/inspection filters cover the full retained selection before bounded cursor pagination. Queue counters retain their complete job/global scope; pages and observations are not a frozen transaction. The monitor is read-only, leaving confirmed controls in each job's workbench. Shared browser response guards protect displayed/reconciled intent without replacing server authorization or checked storage.

[API data-directory ownership](architecture/api-data-ownership.md) now guards the previously assumed one-owner boundary with exclusive filesystem creation before recovery or background writers. Runtime checks and latched loss stop new domain handlers/queue dispatch; coordinated teardown drains actual returned handler promises, callback middleware, queues, monitoring and final audit/statistics writes before clean release. Offline exact-inspection recovery retains original claim/gate bytes and operator intent. This is a cooperating local protocol, not distributed fencing or automatic stale-lock repair; runtime/recovery checks remain deferred.

[Server workbench checkpoints](architecture/server-workbench-drafts.md) now add explicit persistence for unfinished CSV review, publication metadata and curated mapping. Server-derived personal ownership or a labelled installation-shared owner scopes separate checked envelopes outside scientific output. A cooperating job lock covers current context, source-aware If-Match and bounded replacement; request intent, tombstones and optional account observations remain separate from job decisions and approval evidence. Explicit restoration and bounded JSON file export/import complement tab-local recovery without automatic merge or server autosave. One API owns the data directory; runtime/recovery verification remains deferred.

[Retained local post-processing](architecture/local-post-processing.md) now owns queued metadata generation/official validation, working-package rebuild and CKAN/piveau transfer after the initial CSV workflow. Exact request IDs and source/profile/code/policy/target bindings precede execution; current bytes are rechecked under the cooperating job lock. Operational journals live outside job output, keep account/control evidence and do not automatically replay interrupted work. Browser history, explicit reconciliation and inspection remain separate from scientific validation, domain-file transactions and independently observed portal contents.

Optional [personal reviewer authentication](architecture/personal-reviewer-identities.md) binds HTTP requests to operator-managed accounts and server-assigned roles. Local/shared-token modes remain available with asserted identity semantics. Personal signoffs/archive receipts retain structured account evidence, and an optional distinct-account policy applies to existing required roles. This identity boundary remains separate from machine authentication, execution ownership and external identity/signature services. Runtime checks are deferred.

[Versioned evidence archives](architecture/archival-releases.md) preserve approved dataset states outside the mutable work output. Creation binds current source-file hashes and metadata/signoff/dictionary observations, validates a copied tree, builds an independent ZIP and publishes its completed receipt by directory rename. Read/download verification is independent of later working metadata. Local retention is application append-only with bounded unfinished copies, separate audit commit and one API owner; it does not establish externally signed or certified storage.

The [live publication workflow](architecture/publication-workflow.md) is the workbench entry point across processing, current metadata, role approvals, package assessment and portal-specific preflights. It recomputes observations from real local evidence under the cooperating metadata lock; its revision is observational rather than mutation authority. Role decisions use separate ledger/metadata review revisions, and actual portal mutations still recompute their own preflights. Shared local locks do not provide distributed ownership or crash-atomic package publication.

SODPUB's local workflow uses a shared TypeScript core called by the API, CLI and evaluation tools. The API coordinates analysis, explicit CSV review and initial evidence-package generation through a [persistent local execution queue](architecture/durable-local-execution.md). Data, metadata, decisions and provenance are retained as artifacts; timestamps and generated package bytes are not deterministic across attempts.

The evidence package distinguishes three classes of output:

1. Data artefacts: original CSV, improved CSV, changeset
2. Metadata artefacts: CSVW, DCAT, DCAT-AP.de
3. Evidence artefacts: PROV-O, BPMN run log, quality reports, SHACL report

Operational state is separate from those public/per-job outputs. The local execution journal owns accepted run intent and CSV decisions. A separate [workflow-control journal](architecture/workflow-control.md) accepts pause/cancellation while computation runs; checkpoints retain the applied state, and checked resume preserves input/broker ownership. The [retained operational audit ledger](architecture/operational-audit-ledger.md) observes actual API progress callbacks and existing audit calls across analysis, semantic/metadata changes, approval/freeze and connector operations, then optionally projects them into PostgreSQL. It is retained even without PostgreSQL and is not bundled into a dataset ZIP containing another job's data. Domain files and the operational ledger do not share a transaction.

```mermaid
flowchart LR
  U[Workbench upload] --> I[Retained source and execution intent]
  I --> E{Selected coordinator}
  E -->|local| A[Serial API analysis]
  E -->|zeebe| Z[Zeebe and authenticated worker]
  Z -->|bound prepare task| A
  A --> R[Explicit CSV review]
  R --> V[Retained review decisions]
  V -->|local| P[Serial API initial package generation]
  V -->|reviewed message| Z
  Z -->|bound complete task| P
  P --> S[Semantic and metadata workbench]
  S --> G[Validation, privacy, approval and freeze gates]
  G --> Q[Retained post-processing queue]
  Q --> C[Explicit CKAN or piveau transfer]
  C --> H[Retained outcome and explicit uncertainty inspection]
  A -. existing audit calls .-> L[Local operational audit ledger]
  P -. existing audit calls .-> L
  S -. existing audit calls .-> L
  G -. existing audit calls .-> L
  C -. existing audit calls .-> L
  L --> D[Optional asynchronous PostgreSQL projection]
  L --> O[Operator history, integrity and delivery status]
```

The planes have distinct responsibilities: per-job artifacts preserve scientific data and transformation evidence; execution state supports checked continuation; operational audit preserves received audit records and their optional database delivery. None of these automatically approves later work or establishes empirical effectiveness. Automatic policy decisions and submitted review requests retain distinct audit origins without claiming independent human judgment.

The current implementation executes the process locally in one API process per data directory. Browser requests submit persisted work and observe progress; the human-review boundary remains explicit. The terminal execution record covers the initial package. Paused/cancelled phases describe retained computation state, with broker cancellation observations recorded separately; a late finished package can prevail over an outstanding stop request. Metadata generation/official validation, working-package rebuild, archive creation and CKAN/piveau publication share a separate retained local operation queue. Semantic edits, privacy approval and freeze retain their existing revision-bound gates; general durable coordination of all remaining mutations is still open. Portal queues retain uncertainty rather than providing a remote transaction. The optional [Zeebe adapter](architecture/zeebe-execution.md) now calls real analysis/packaging through this queue, with exact broker binding and a retained review-message boundary. Its runtime/recovery verification is deferred. The older eight-task BPMN contracts remain separate; neither distributed computation nor equivalence with that full model is established. Execution-context artifacts explain the selected coordinator without relabeling the local core log as an independent broker trace.
