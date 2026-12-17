# Combined semantic model overview

Unreleased after finalized **1.145.0**. A source-owned overview connects the primary model, accepted child models, literal assignments, same-dataset relationships, child relationships and retained separate-target model evidence in one bilingual view. Production/type compilation is separate from **deferred functional, browser, concurrency and semantic-equivalence verification**; see the [implementation record](../research/modeling-overview-implementation-2026-10-24.md).

## One model inventory, explicit check scopes

Open **Row and entity model**, then **Combined model overview / Gemeinsame Modellübersicht**. Loading is explicit and requires a completed CSV workflow. Nodes represent **models/evidence revisions**, not individual RDF subjects or CSV records. Counts include missing-model dependency placeholders. Root and child property/reference editors remain separate reviewers of actual applicability and values.

The view preserves these distinct scopes:

| Item | Meaning of its observation |
|---|---|
| Primary model | The existing source/model/ontology loader recomputes the saved row model, retaining current, stale or missing status. |
| Child model and hierarchy link | The ordinary child-options checker reuses actual source, ontology, ancestor/model and assessment comparisons. Stale models stay visible. |
| Same-dataset row or child relationship | The ordinary source relationship-options checker reuses its existing full assessment/evidence comparison. A current result remains that check's bounded applicability result. |
| Literal assignment | An active accepted primary decision or assignment of an accepted child model is retained evidence only. This overview does not independently reapprove each literal, CSVW application or current value-rule result. |
| Relationship to another job | The source job's retained relationship/target snapshot is shown without loading the target job. Current target existence/model/value/presence/currency remains **unchecked**. |

There is no combined “everything is ready” verdict. A current source check is not current portal publication, general OWL consistency, official metadata conformance, complete export validity or approval. [Instance RDF preview/export](instance-rdf-export.md) still independently revalidates all required source/target/model/policy evidence under its existing locks. Export-level joint graph rules and portal/role approvals remain separate.

Distinct retained target snapshots receive distinct nodes even when they name the same target job and child key. IDs bind the full retained target snapshot hash, preserving different reviewed alternatives rather than silently merging them into today's model. A removed or unavailable local source child remains an explicit missing dependency; its relationships are never reinterpreted as primary-source links. The overview does not restore old model definitions.

Only columns actually referenced by the displayed model identities, assignments and relationships receive current-source header excerpts. Retained indexes outside today's CSV remain visible with **No longer present in current CSV**. Child identifier choices come from that child's actual retained own/inherited identity binding, including stale models; they are not silently rebuilt using a changed primary identifier. The later [own/shared child integration](shared-child-editor.md) supplies actual ordered own identifiers where selected. Current header names describe current positions, not reconstructed historical headers. Target identifier positions belong to the target job and receive no current-source header names.

## Read-only source assembly

`GET /api/jobs/:jobId/modeling/overview` requires the existing model-read **data-steward/admin** authorization, exact lowercase v4 job UUID and no query parameters. It uses one cooperating source-job metadata lock, one bounded CSV/CSVW context and the existing child/local relationship readers. Three internal options/context helpers accept that already loaded context; their ordinary callers retain default loading behavior. The existing source loader itself is unchanged.

The overview handler performs no target job lock, network/portal request, row-value/example response, model/history write, RDF export, draft restoration or approval. Ordinary runtime monitoring remains separate. It returns a complete bounded `sodpub-modeling-overview-1` observation with source hashes, row-model state revision, timestamp, deterministic inventory revision, model/relationship/literal collections and explicit scope flags `approvalsGranted=false`, `rdfGenerated=false`.

The revision binds the projected inventory and existing model/child/relationship context/history revisions. It is a source observation identifier, not an independent signature, source/environment archive, immutable scientific receipt or proof against an external filesystem administrator. One API owner and existing cooperating lock semantics still apply. Literal rules are represented only by the presence of explicit rules; allowed values, predicates, actor/rationale text and source data examples are not copied into this inventory. Model IRIs and current column headers remain authorized model metadata, not an anonymization guarantee.

Malformed/unavailable histories, impossible contracts or complete-scope limits return unavailable; no retained selection is silently omitted to construct an apparently complete result. A missing root review can still produce an explicit missing primary node. Saved histories that cannot be safely read do not become empty successful inventories.

## Workbench use

The complete observation remains available while the operator filters the entity list or selects a model to inspect its incoming/outgoing relationships and literal assignments. **Show complete model** resets that selection; displayed item counts stay separate from complete inventory counts. Search changes only display, not source semantics. Declared classes include conditional types; their appearance does not assert every row has all those classes.

**Open relevant editor** scrolls/focuses the existing primary/literal/row/target/child/child-relationship editor. It does not load or replace its inputs, select a property, migrate an old review, restore a draft or grant confirmation. Ordinary editor option loading and renewed individual review remain necessary. Existing unsaved-work/processing restrictions still govern loading/navigation.

The root modeling area now aggregates independent root/child editor busy notifications under stable owner callbacks. Completion of one read cannot release the account/job navigation guard while another modeling editor remains active. A child's own notification is not fed back as its own disabled state. Initial mount/cleanup notifications are retained without changing the underlying domain editors' review semantics.

Overview reads have a **120-second** client deadline, cancellation and bounded fatal-UTF-8/JSON parsing with the shared strict display guard. Results are adopted only for the same job/API/access-header/editor-context key and immediately hidden when that binding changes. A timeout/cancel does not prove the read-only server computation has stopped. The loaded complete observation can be downloaded as JSON, including its unverified scopes and source hashes. This JSON is **not an importable model/draft** and is never posted back for application. The diagram does not synthesize entities or perform ontology alignment.

## Bounds

| Scope | Maximum |
|---|---|
| CSV and CSVW inputs | 8 MiB each, using the existing bounded regular-file reader |
| Current source columns | 20,000 |
| Model/dependency/target-snapshot nodes | 512 |
| Relationships, including hierarchy | 512 |
| Retained literal assignments | 256 |
| Selected current-source column descriptors | 2,500 |
| Current header excerpt | 120 UTF-16 code units, original unit length/truncation explicit |
| Complete JSON response/browser read | 1 MiB |

Existing import/history/model/expression/reference limits remain additional constraints. No pagination or prefix response stands in for completeness. Large valid models may require individual editors when the overview limit is exceeded. This overview does not itself extend identity or graph traversal, preserve source/environments, inspect current foreign targets or apply automatic mapping. The later [own/shared child integration](shared-child-editor.md) implements explicit local own-key grouping and distinct entity/occurrence counts. Inferred identity, cross-model/job merging and the other broader extensions remain separate work.
