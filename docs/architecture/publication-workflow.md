# Live publication workflow

The Unreleased [local publication handoff](publication-handoff.md) adds a manually loaded, separately bounded view of existing optional CSV hosting and alternative CKAN/piveau preflights, exact targets, retained API outcomes and guarded next-editor navigation. It makes no remote request or approval and preserves the seven stages below. New runtime/API/browser/default-preview equivalence verification remains deferred.

The Unreleased [cross-dataset work overview](cross-dataset-workflow-overview.md) now consumes this same observation contract. It adds a shared bounded response reader and job-bound target waiting/focus for both global and per-job navigation. Its observations never authorize a mutation; all action gates below remain unchanged.

The workbench now also exposes a separate [saved-work resumption overview](workbench-resumption-overview.md). It lists personal/shared checkpoint metadata and navigates to the exact editor, without adding a workflow stage or approval prerequisite. Source-unchecked saved input and independent JSON rescue never supply the live metadata/role/package/portal readiness indicators described here.

The sixth retained operation kind, [instance RDF export](queued-rdf-operations.md), connects reviewed modeling to the common lifecycle. Own pending RDF work activates the existing metadata stage and `rdf` navigation; latest own RDF outcomes are optional retained summaries rather than fresh integrity checks. Foreign pending RDF operations referencing this job yield unknown downstream gates, `referenced-rdf-operation-pending` and `operations` navigation without waiting behind target locks. Target workbenches observe these dependencies independently of history pagination. Pending intent is not a target lease; final ordered-lock validation remains authoritative. The seven stages and real portal prerequisites are unchanged.

The workbench connects CSV processing to controlled portal publication. This workflow was introduced after the 1.144.2 archive; its later cross-dataset extension is Unreleased after finalized 1.145.0. Bounded observation/navigation checks are recorded in the [workflow overview follow-up](../research/workflow-overview-verification-2026-10-22.md). Broader action, conflict, recovery and live portal checks remain separate.

## Observation and navigation

`GET /api/jobs/:jobId/workflow` returns `sodpub-publication-workflow-1` for an exact lowercase local job UUID. With optional user authentication enabled, it requires at least the auditor role. The response is `no-store` and includes:

- Seven stages: analysis, CSV review/processing, metadata, privacy role, combined role approvals, evidence package and portal publication.
- Dependencies, explicit status, technical reasons, evidence paths and a workbench destination for each stage.
- Current required-role decisions, their validity and the exact draft/review revisions for a new decision.
- Independent CKAN and piveau preflight states and revisions; an unconfigured optional target does not prevent using the other target.
- A recommended destination and permissions calculated with the existing API role rules.
- Observation time and a content revision excluding that time. This revision identifies the returned view; it does **not** authorize a mutation.

Preparing, running, awaiting-review, paused, cancelled and failed jobs return lifecycle observations without waiting behind the initial pipeline's long-held lock or reading partial output. Pending retained post-processing also returns activity without waiting behind its job lock, with dependent gates explicitly unknown. Otherwise completed jobs are read under the same in-process metadata lock used by cooperating metadata, signoff and connector mutations. The common metadata/signoff observation is reused by both read-only connector preflights. The actual publication functions still recompute their own checks when called. An optional separate operation-observation timestamp and per-target operation summary identify retained activity/outcome, local target-preflight currency and unknown-outcome inspection needs.

Missing or unreadable evidence produces an `unknown` section. It is not converted into an approval. Both connector preflights reuse their real publisher implementations without calling a portal. This avoids a separate, more permissive definition of publication readiness in a generated dashboard. Generated action-center, research-readiness and public-release artifacts remain accessible as evidence; they do not supply the main workbench's approval indicators.

The workbench displays the observation time, can refresh explicitly, refreshes after connected edits/actions and polls while initial processing or retained post-processing is pending. A failed refresh removes the current approval signal. Unsubmitted data/metadata/semantic edits suppress current workflow observations and disable approval/package/publication actions. Pending operations keep their activity view visible while mutations remain disabled. Job switching and page exit account for unsaved approval/package/portal rationales through the existing dirty-state mechanism. This is an observed local state, not a continuous subscription to other clients or external filesystem changes.

## Review and approval

Open **Rollenfreigaben / Role approvals** in the central panel. Inspect the required roles, current decisions, actor/account observations, timestamps and rationales. Choose an allowed role, supply a rationale, select approval/rejection/changes and confirm the displayed state. Local/shared modes accept an asserted name; personal mode displays the authenticated account and the server binds that identity. Approval is enabled only with current validated metadata; rejection or requests for changes can be recorded earlier.

The existing signoff endpoints now expose/accept an additional `reviewRevision`:

```text
GET  /api/jobs/:jobId/approval/signoffs
POST /api/jobs/:jobId/approval/signoff
```

`reviewRevision` hashes the exact ledger bytes, draft revision, current metadata binding and identity policy. The workbench always supplies this token alongside `draftRevision`. The API checks it under the metadata lock **before** changing the ledger. Another role's intervening decision, a changed draft, a different current validated metadata binding or a changed policy returns HTTP 409. This prevents the workbench from overwriting a decision based on an obsolete displayed ledger. Existing API clients that omit the new optional token retain their prior behavior and do not receive this additional concurrency check.

Superseded decisions remain in ledger history. Names and rationales remain visible in the local workflow response and ledger. Local/shared-mode names are assertions. The optional [personal account mode](personal-reviewer-identities.md) adds server-authenticated accounts/roles, structured signoff identity and distinct-account enforcement across required roles. Legacy asserted approvals need fresh personal confirmation in that mode. Account assignment still trusts the operator; external human identity verification and signatures remain separate work.

The privacy stage follows the ledger's existing **risk-dependent required-role policy**. A separate privacy reviewer is required by the current policy for high-risk inputs. `not-required` means only that this stored policy does not require that additional role. It does not certify privacy, validate the risk policy independently, remove the steward's responsibilities or establish legal compliance. The automatic screening artifacts remain advisory.

## Evidence package

The package stage reports the retained stale flag and integrity assessment, including missing/invalid state. It does not rehash the current directory or ZIP on every dashboard read. The explicit workbench package action now submits a [retained local operation](local-post-processing.md), with actor, rationale, confirmation and checked current input observation. Its history distinguishes acceptance, execution and assessment outcomes. The earlier synchronous package-refresh endpoint remains compatible.

The manual refresh now holds the job metadata lock. Data-dictionary writes use that lock and mark the package stale before their writes as well. Refresh assesses the directory before publishing the replacement ZIP; it preserves the preceding ZIP until final archive creation. Its local assessment action is included before final checksum/ZIP generation and explicitly describes assessment before archive creation. Only the later API result and external audit event confirm that archive creation returned successfully. A caught finalization failure marks the package stale and is not shown as successful in the new workbench action.

This remains a directory-plus-ZIP operation, not an immutable versioned release store or a crash-atomic multi-file transaction. An abrupt stop between status/report updates and archive completion still needs recovery verification. The retained integrity assessment and any existing freeze descriptor must not be represented as a fresh verification of current ZIP bytes. Single-process locks also do not protect against external programs, multiple API owners or legacy writers that do not participate in that lock.

## Publication

[Queued archival creation](queued-archival-operations.md) now has a separate retained operation summary and archive navigation. While it is pending, the package stage reports activity and dependent gates are unknown without waiting behind the archive lock. A retained receipt reference is historical evidence, not a fresh check of files or proof of portal publication. Archival versions remain independent of the real portal preflight gates.

Each target opens its metadata tab and preview. Both workbench transfers now use [retained queued publication](queued-portal-publication.md), binding the displayed target revision and current source bytes with an explicit actor/rationale. HTTP 202 confirms server acceptance only. Background operations retains execution and connector outcomes using the operation UUID as attempt UUID. A lost submission response can be explicitly reconciled using the exact saved request; it is never automatically repeated. Legacy synchronous publisher APIs retain their earlier contracts.

CKAN completion means its selected dataset/resource actions returned. Piveau keeps its metadata-only transfer and separate accepted/rejected/uncertain outcomes; HTTP acceptance does not prove indexing, metrics or current portal contents. Unknown remote effects block another queued transfer to the same job/target until explicit inspection with actor/rationale; inspection preserves the original result and never retries. Queued withdrawal, interruption handling and separately confirmed new attempts use the common operation controls. The workbench prevents switching during submission, but accepted server work continues after navigation while the API remains running. Completion refreshes open connector histories and the common workflow view.

The central portal stage deliberately remains a publication action/preflight observation. It never marks a target remotely published from local readiness alone. The package's stale flag is independent: these connectors transfer selected resources or metadata rather than the ZIP. Publishing may itself create new local evidence and make the ZIP stale, so an updated archival package can follow publication. No new mandatory freeze/ZIP gate is added to the real portal policies.

## Remaining technical work

Verify the full browser flow and conflicts/recovery, and check the real portals. [Versioned checksum-bound archival releases](archival-releases.md), an individual dictionary editor and [personal account authentication](personal-reviewer-identities.md) were added on 2026-10-19, with functional checks deferred. Archives retain separate files and a rebuilt ZIP outside the mutable output; the working package operation itself is still not a crash-atomic multi-file transaction. External identity verification, distributed ownership and durable coordination beyond the six retained post-completion kinds remain separate architectural work. The actual empirical study and independent evaluation remain deferred. See the [original implementation record](../research/publication-workflow-implementation-2026-10-18.md).
