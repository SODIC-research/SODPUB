# Semantic publication handoff

Unreleased after finalized **1.145.0**. The selected dataset's [publication workflow](publication-workflow.md) now includes a manual **Semantischer Übergabestand / Semantic handoff status** linking source models, retained RDF export evidence and navigation to the existing editors. This is an optional observation, separate from the seven existing CSV/metadata/privacy/approval/package/publication stages and their actual mutation gates. **The agent has not called the new endpoint, run its reader/guard/client, opened it in a browser or exercised a fixture.** Source compilation/static inspection is separate from deferred functional/browser/resource/concurrency verification. See the [implementation record](../research/semantic-handoff-implementation-2026-10-26.md).

## Retained local SHACL findings, version 2

Unreleased extension, **29 October 2026**. The manual observation now joins three parts of the semantic workflow: reviewed source/model inventory, independently assessed retained RDF exports and the [local instance SHACL assessments](instance-shacl.md). Its response schema is **`sodpub-semantic-workflow-2`**, with a separately versioned `validation` observation and exact retained export-evidence hashes. Older downloaded version-1 reports remain original data; they are not silently upgraded or accepted by the current version-2 guard.

The same existing endpoint and Data Steward/Admin authorization apply. The existing source lock is retained while profile and attempt files are read; the current path also retains the original ordered source/target locks. Waiting/pending responses have `validation: null`, because no complete semantic inventory was read. The source-only fallback can inspect historical profile findings but does not turn an unassessed export into a current one.

For each retained attempt, the collector uses the ordinary complete evidence reader to check original request/source/profile/software/report/result artifacts and receipt hashes. It does **not** execute the SHACL engine. It then joins:

- The original export revision, original **export-evidence hash** and original Turtle hash to this same observation's checked export inventory. A revision or identical Turtle hash alone is insufficient when the original evidence record differs.
- The original profile ID and complete profile-record hash to the separately checked local profile inventory. Missing/different/damaged sibling profile records remain visible, independently of the self-contained historical assessment. They do not erase original captured evidence.
- Each outcome and original attempt/receipt identity without selecting a latest result, preferred profile or global winner. Multiple profiles may give different findings for the same export; all remain separate.

For a `started` attempt, the ordinary reader confirms the original start/intent receipt only; complete source/output capture is unconfirmed. Its joins identify the declared selection and do not claim a completed data assessment. Only completed attempts can enter the bound-to-current-export count. A failed terminal attempt retains checked captured sources and any declared partial outputs, while still yielding no successful assessment result.

The original RDF history reader exposes an internal callback after its complete retained-byte read, allowing the handoff to reuse exact evidence hashes without rereading the exports or changing the existing public RDF-history response. Standalone history/download/current checks retain their original contracts.

| Display | Meaning |
|---|---|
| Available / damaged profiles | Complete local profile inventory; not a selected policy or count of approved vocabularies |
| Completed / start unconfirmed / failed / damaged | Individual retained attempt states; `started` never claims a live process |
| Completed attempts bound to a current export | Exact original export evidence/Turtle match plus independently checked current export status, **regardless of assessment outcome**; not a count of conforming graphs |
| Outcome counts | Separate `conforming`, `violations`, `result-limit` and `no-data-focus` counts across all completed attempts, including historical exports |
| Individual details | Original attempt time/ID/receipt hash, profile ID/binding and export revision/currency/binding; no CSV values, actor names or rationales |
| Inventory unavailable | Null profile/attempt counts and no successful partial list; does not imply no profiles, no findings or successful validation |

The new profile/attempt payload reader reserves at most **128 MiB per request**, including each file's size-plus-one growth probe and reads that later fail integrity/parsing. The same budget is reused if the existing current path falls back to source-only inspection. Reads stop before admitting a file larger than the remaining reservation. This budget covers the additional profile/assessment payload reads, not all existing source/model/export work, filesystem metadata or process RSS. Each ordinary file/attempt/profile bound remains in force. Admission remains two requests globally and one per source job, with the existing cooperative 180-second deadline and 64 KiB complete response bound.

Unknown/oversized directory inventories, cancelled observations and individual damaged evidence are distinct. Structural/whole-inventory failures produce an unavailable validation block, while well-enumerated damaged entries retain their fixed IDs. Budget exhaustion discards the entire validation prefix and reports `read-budget-exceeded`. Cancellation is propagated and does not become a successful unavailable result. An individual in-flight file read/parser can settle before the next cancellation checkpoint; this is not hard preemption.

The bilingual workbench adds counts, per-attempt details and navigation to existing RDF/profile editors. These fields are part of the existing content SHA-256 and complete client guard, so the downloaded JSON binds the same original joins. Existing account/job/source/dirty/busy/generation checks still invalidate obsolete observations. The display does not approve a current model or publication, start an assessment, write job evidence, fetch a portal or select a profile. A separate explicit assessment request remains necessary.

No new collector, reader-budget option, cross-export guard, API/browser/fallback/limit path has been exercised as verification. See the [implementation record](../research/semantic-validation-handoff-implementation-2026-10-29.md). Final-window work includes exact/changed/missing sibling evidence, conflicting profile outcomes, absent focus and result limits, current-versus-fallback joins, complete read reservations, corruption, cancellation, reader admission, JSON integrity, guarded navigation and whole Node/Docker behavior.

## From the workflow to actual semantic evidence

After selecting a dataset, use **Check semantic status** explicitly. The panel fetches `GET /api/jobs/:jobId/workflow/semantic` only for the selected job. It does not add automatic checks to the cross-dataset work overview or root polling cycle. The endpoint requires Data Steward or Admin when authentication is enabled; it returns no-store responses and accepts no query parameters or semantic input/approval body.

The observation connects:

- The existing [combined model overview](modeling-overview.md): current/stale/missing primary and child models, model relationships, retained literal selections and distinct retained foreign-model versions.
- The existing instance RDF history and complete current applicability/byte checks, using each retained export's own graph policy. Valid retained exports can be current, stale or unassessed; damaged/unreadable individual receipts remain explicit.
- The same source CSV, CSVW and model-state identities. Prepared current-policy contexts are compared with the model overview under the shared locks before a current export claim is returned.

Counts describe model selections/retained exports, not emitted data entities, scientific quality, independent reference judgments or completeness percentages. Foreign-model version count can include multiple snapshots of the same other dataset. Literal/foreign details in the overview remain retained inventory; a current export additionally passes the existing full source/target/property/value/graph-policy and byte rules for that export scope.

## States and action boundaries

| State | Meaning / ordinary next action |
|---|---|
| CSV completion required | Finish initial processing/review before inspecting completed semantic state. |
| Operation or dependency active | Existing local operation state is pending/unhealthy; inspect operations instead of overtaking known work with an expensive read. |
| Primary model missing | Open modeling and make the ordinary reviewed source-model choices. CSV-only use does not become a mandatory RDF workflow. |
| Recheck semantic evidence | Source models/local relationships need review, or some export evidence is damaged/unassessed. Open the existing editors/history. |
| Check or create RDF output | No checked current retained export exists in the assessed history. This is **not** a claim that the model is already exportable. |
| At least one current RDF export evidenced | At least one retained version matches the checked source/CSVW/model/target context under its own existing graph policy. This is neither a publication approval nor a claim that a portal received it. |
| Current status unconfirmed | Complete target-dependent checking is unavailable; retained-only evidence must not become a current export claim. |

Actions navigate through existing workbench behavior to modeling, RDF, processing, review or operations. They do not restore a draft, choose an ontology/property, approve a model, create an export, sign off metadata or publish. The RDF editor/publishers keep their independent fresh checks and actor/revision requirements. An optional semantic report does not change CKAN/piveau resource policies or metadata/role gates.

Model/export cards show complete checked counts for the returned scope. Missing assessments are null/unassessed rather than invented zero-valued failures. If separate target data cannot be checked, the fallback owns only the source lock and reads retained history without promoting it to current. Current export counts require a matched CSV/CSVW/model binding and the ordered source/target scope. Other malformed/oversized failures return no successful prefix.

## Locks, work and cancellation

The primary combined read uses the existing globally ordered source/target locks. The source model builder is exposed as an internal unlocked operation, avoiding recursive lock acquisition while retaining the existing standalone overview wrapper. The RDF history helper is similarly reusable under the appropriate caller-owned locks. Existing callers retain their original default behavior.

Known queued/running work, referenced target operations and an unhealthy coordinator are observed before expensive reading, again after lock acquisition and after assessment. Concurrent changes can still cause a lock wait; this is not nonblocking transactional access. Target discovery is rechecked by the existing lock helper. Failure can fall back to source-only retained evidence; cancellation does not produce a positive fallback.

To assess currency, existing RDF preparation may materialize Turtle **in memory** for each distinct retained graph policy. It does not commit an RDF file or change an export receipt. Existing RDF/model/history/input limits remain in force. Source/target cooperating writers are covered by the lock order; filesystem administrators, host/resource limits, loaded-code identity and arbitrary external writers are not attested or fenced.

| Bound | Scope |
|---|---|
| Response | 64 KiB before UTF-8/JSON decoding in the browser; shared complete guard in API/client. |
| Retained export history | Existing maximum 20 versions; policy assessments reuse the existing per-policy cache. |
| Concurrent new handoff reads | Two globally, one per source job; further requests return 429 without starting another handoff read. Other existing endpoints keep their own contracts. |
| Cooperative API/client deadline | 180 seconds; abort checkpoints between history/policy assessments. An individual in-progress calculation or lock wait may finish later. |

Browser cancellation/disconnect stops waiting and signals the server. It cannot hard-preempt an individual existing RDF calculation. No mutation, hard termination or automatic retry follows a failed read. API return paths suppress responses to disconnected clients; reader admission is released when its actual operation finishes.

## Browser freshness, integrity and export

The browser validates complete shape/count/source/scope invariants, requested job ID, bounded bytes and the SHA-256 content revision. The shared content projection excludes `observedAt`/`revision`; the revision is an observation identity and never a mutation token. `observedAt` describes completion of the checked observation, not a guarantee that it stays current afterwards.

Dataset/access/workbench revisions, unsaved source changes and active work invalidate older results. Generation/context fences prevent late responses from restoring a different selection or credential context. There is no browser persistence or automatic retry. Other clients can change sources/targets before the next explicit check, so a loaded report remains a timestamped observation rather than a live availability signal.

**Loaded observation as JSON** downloads the already checked response. It contains job/source/model/export hashes, counts, states and scope; it excludes CSV cell examples, actors, rationales, ontology labels and credentials. No new server artifact or scientific ranking is created. The existing RDF editor/history remains the place to inspect/export chosen graph policies and original receipts.

## Documentation and remaining evidence

The endpoint catalog, authorization descriptor and generated [OpenAPI specification](../api/openapi.json) now describe `SemanticWorkflow` and its nullable/retained/current scopes. Read-only extraction and cancellation hooks are internal code reuse; the public original model/RDF representations and publication decisions are not replaced.

Actual API/auth behavior, stable/missing/stale/damaged/foreign-target states, current policy/source bindings, metadata-lock races, pending work, resource/cancellation limits, browser navigation, invalidation, response integrity and JSON export still need functional/browser verification in the planned 23–30 November window. Compilation and internally consistent local build documents do not establish those outcomes. The finalized 1.145.0 archive remains immutable; this implementation remains Unreleased.
