# Reviewed child sources across local datasets

Unreleased [explicit JSON-array references](multivalued-references.md) now support multiple exact targets from emitted child sources to primary/child targets. Ordered composite arrays are zipped, and nonempty raw references beneath absent sources still block acceptance/export. Item-level explanations use schema 3; default single-reference schemas/methods remain available. Functional/browser/RDF-equivalence verification is deferred.

Implemented in the local working tree after archive 1.144.2. Functional/regression/browser tests remain deferred at the maintainer's request. Compilation is recorded in the [implementation note](../research/cross-dataset-child-sources-implementation-2026-10-18.md).

Cross-dataset relationships can now originate from an accepted named child or descendant. Explicitly choose a source model and a primary or child target in another completed local job. Source children use their own class and IRI prefix while inheriting the primary identifier tuple. References use the target's ordered one-to-four identifier components, preserving original lexical values and leading zeros. Source and target identifier arity may differ.

Only actually emitted source children participate in resolution, required-reference checks, uniqueness, coverage and target-reference counts. Both endpoints' own and ancestor presence, values, types, identifiers and model evidence are checked before projection. Every source/target finding retains its original CSV data-row number, excluding the header. A nonempty reference beneath an absent source child blocks acceptance and independent generation, even when references are otherwise optional. It never becomes a primary-source link or disappears silently.

## Address child to primary geolocation

1. Complete CSV review for [cross-dataset-geo-targets.csv](../../examples/datasets/cross-dataset-geo-targets.csv), preserving its identifiers and coordinates. Import [nested-geography.ttl](../../examples/ontologies/nested-geography.ttl), then confirm a primary model with identifier `id`, class `https://example.org/sodpub/nested#Geo` and prefix `https://example.org/sodpub/child-source/geo-targets/`. No target RDF export or target literal mapping is required for these reviewed local references.
2. Complete a separate source job from [cross-dataset-address-sources.csv](../../examples/datasets/cross-dataset-address-sources.csv). Preserve identifiers, postcodes and reference values. Import the same ontology and confirm a primary Person model using `id` and prefix `https://example.org/sodpub/child-source/people/`.
3. Import [cross-source-address-template.json](../../examples/ontologies/cross-source-address-template.json) in the source's named-child editor. Check and explicitly accept `address`. Its own nonempty rule emits Address children on original source rows 1 and 3, retaining street/postcode strings such as `01234` and `00001`. Original row 2 has no Address.
4. In cross-dataset relationships, load jobs, select the Geo target job and load the initial context. Choose source child `address`, leave the target on primary entities, then reload context. Inspect both model classes/prefixes and the source child review's actor, rationale, time, parent binding and complete history hash.
5. Import [cross-source-primary-relationship-template.json](../../examples/ontologies/cross-source-primary-relationship-template.json), or select source reference `targetid` and property `https://example.org/sodpub/nested#hasGeo`. The draft requires references, unique targets, complete target coverage and target cardinality one through one.
6. Check the mapping. Intended results: source row **1** resolves to original target row **2**, and source row **3** to target row **1**. Two source children reference the two targets once each. The absent source child on row 2 is outside the required-reference population and its empty reference is allowed. Enter reviewer/rationale, confirm the exact source/target models and accept.
7. Preview and confirm source RDF without primary literal assignments. Intended output: **3 primary subjects, 2 own Address subjects and 13 triples**: five types, four street/postcode literals, two Person-to-Address links and two Address-to-Geo links. No Geo target type/literal triples are copied. Leave joint primary outgoing coverage and connectivity disabled for this fixture because source Person row 2 remains isolated. Existing joint policies still govern the full emitted source graph.

These are manual expected outcomes, not executed verification. Source-owned children remain part of their source job's local RDF; only foreign target triples are excluded.

## Address child to a target descendant

Prepare the target job's Person/Address/Geo hierarchy from the [child-target geography workflow](cross-dataset-child-targets.md#descendant-example). Finish all target child reviews first. Use the same source Address setup above with its distinct `child-source` prefixes. Choose source `address` and target child `geo`, then reload context and import [cross-source-child-relationship-template.json](../../examples/ontologies/cross-source-child-relationship-template.json).

Intended resolved original rows are source 1 to target **3**, and source 3 to target **1**. Target original row 2 emits no Geo and is outside selected target coverage/cardinality. The intended source RDF still has five own subjects and thirteen triples. The target's Person/Address/Geo graphs are not copied. The target and source prefixes deliberately differ: all known source primary/child IRIs must avoid every known selected-target-job primary/child IRI, including unused entities.

When the selected target is primary, unrelated target child models/history are outside that target snapshot and only primary target IRIs are known to this check. Selecting a child target checks the full active target child model set and its known IRIs. Source children always require the complete active own model set. These checks establish no workspace-wide identity proof.

## A descendant as source

For a separate source job, use [nested-geography.csv](../../examples/datasets/nested-geography.csv), the same ontology and primary Person setup. Confirm [cross-source-address-template.json](../../examples/ontologies/cross-source-address-template.json), then [cross-source-geo-template.json](../../examples/ontologies/cross-source-geo-template.json). This creates Geo sources beneath Address on original source rows 1 and 3.

Use [reference-system-target.csv](../../examples/datasets/reference-system-target.csv) in another completed job. Confirm a primary ReferenceSystem model using `code` and prefix `https://example.org/sodpub/child-source/reference-systems/`. Choose source child `geo`, primary target, reference column `crs` and property `hasReferenceSystem` from the same example ontology. References `EPSG:4326` remain exact lexical values. Required references and full target coverage may be enabled; select target cardinality minimum/maximum two if that is the intended constraint. Unique targets must remain disabled because both emitted Geo objects reference the same target.

Intended outcomes: source rows 1 and 3 both resolve to target row 1. Its reference count is two with first source row 1. Source row 2 has neither Geo nor reference. Without primary literal assignments or an own ReferenceSystem child, intended source output is **7 own subjects and 21 triples**: seven types, eight child literal values, four hierarchy links and two foreign links. This demonstrates child sources below another child; the same existing three-level/four-model limits apply. No scenario was executed.

## Explain an absent source

Use [cross-dataset-address-absent-source.csv](../../examples/datasets/cross-dataset-address-absent-source.csv) in a separate source job with the Address setup. Row 2 contains `targetid = 001` but has no Address. The complete check should return one `absentSourceReferences` finding at original row 2 and refuse acceptance, including when `required` is disabled.

Explain original source row 2 directly below the preview. It should report `source-child-absent`, own/ancestor source presence, the unchanged reference excerpt and `absentSourceReference: true`, with no invented source IRI or resolved target. An absent source with an empty reference has the same absence resolution but no populated-reference violation. Source rows 1/3 remain explainable using their original positions, not projected positions 1/2.

Child-source observations use `sodpub-target-relation-row-explanation-2`; existing primary-source-to-child observations retain schema 1. Resolved primary targets use `resolved-primary`; resolved children retain `resolved-child`. Actual domain/range classes and full source reference-use counts apply to emitted sources only. Per-object membership for an absent source is not applicable. A row explanation and its JSON download grant no decision or export approval. Response limits remain 64 KiB and cell excerpts 200 UTF-16 units; full unchanged values determine resolution.

## API and selection identity

The existing options/check/review requests accept optional `sourceResourceKey`, alongside optional `targetResourceKey`. Omit a key to explicitly use that job's primary entities. Empty strings, null, unknown keys and attempts to use the same job as both endpoints are refused. Canonical UUIDs, completed-job requirements, data-steward/admin authorization, no-store responses and ordered metadata locks remain in force.

| Operation | Child-source behavior |
|---|---|
| `POST .../target-relations/options` | Returns source child choices with stable/current availability. A supplied source key loads its actual class/prefix, original identifier columns, presence counts and compact review evidence. |
| `POST .../target-relations/check` | Requires the exact paired options revision and reference/property/rule selection. Child-source assessments use `sodpub-source-child-relation-check-1`, with the underlying applicability method, source model/counts, original-row findings and absent-source report. |
| `POST .../target-relations/review` | Acceptance/rejection binds the exact assessment and both selected endpoint keys. Removal uses the source history revision, retained source/target keys, reference tuple and property; current model/target availability is not required. |
| `POST .../target-relations/explain-row` | Requires the full checked selection, exact assessment revision and any original source row, including an absent source. At least one child endpoint must be selected. |
| `GET .../target-relations/history` | Retains source/target child scope, review evidence and source/target snapshot hashes. Reading retained decisions does not assert current validity. |

Selection identity is target job + ordered reference tuple + optional target child key + an explicit optional source-key object. The source-key component cannot collide with the existing target-key component. Primary-source selection keys retain their earlier representation. Different source models can use the same reference columns independently; acceptance replaces only that exact selection. Removal and audit events identify the source key when present.

History responses use `sodpub-target-relation-history-2` and explicit child capability flags once any retained decision contains a source or target child endpoint, including removed/rejected decisions. Pure primary-to-primary histories retain response schema 1. The stored review-file schema and history revision calculation remain unchanged. Older clients must reject schema 2 rather than omit an endpoint key and accidentally prepare removal of another primary relationship. The current frontend accepts both response schemas and refuses child entries disguised under schema 1.

## Review dependencies and export

Child-source decisions bind the exact source primary review and selected child review, plus SHA-256 of the complete source child-history file. Selected child/ancestor bindings remain part of the snapshot; retain the full source evidence package for independent replay. Child targets retain the equivalent target snapshot. New source, target, child or ancestor evidence requires renewed checking/acceptance; it is not silently adopted.

**All active source child models must use stable `sodpub-nested-context-2` bindings**, including unselected siblings. Legacy contexts include relationship history, so accepting a child-source link could otherwise stale a source sibling and immediately block its own export. Reconfirm the whole source hierarchy top down before choosing a child source. Legacy target models retain their existing rules; stable target migration is recommended before reciprocal links. See [review scope and migration](nested-review-context.md).

Source/target snapshots exclude relationship histories and do not recursively traverse target graphs. New child-source acceptance therefore does not itself redefine stable child-model facts. Source child-history decisions still conservatively stale existing child-source links. Source-owned removal is retained when models or target files are unavailable.

Existing additional local child-relationship bindings can still require refreshing after relationship-context changes. Reconfirm those relationships after finishing source/target model decisions and cross-dataset links. Their separate relationship history does not redefine stable child-model history or create a recursive snapshot dependency.

Generator **`sodpub-instance-rdf-36`** independently rebuilds source/target views from full CSV/models, refuses populated absent-source references, resolves emitted sources only and uses the actual child IRI as RDF subject. Own source child models must be present in the same export model set and are independently materialized with their types/literals/hierarchy. It rechecks existing reference criteria, namespace separation and joint source-graph policies. Relationship statistics and graph edges identify the source child. Fresh current RDF exports require a new preview/confirmation; older receipts remain retained.

Repeated mappings may reuse a fully checked view within that single RDF call. Source models are fixed for the call; target reuse additionally requires identical CSV/model-array/root-definition objects and the exact child key. The API shares a target definition only after its complete current snapshot matches retained evidence. Job IDs, serialized definitions or ontology hashes alone are insufficient. No view is cached between requests or retained as a substitute for later validation.

Existing primary-source checks/assessment methods and their retained decision snapshots remain unchanged. Options/check responses remain bounded to 1 MiB, retained decisions to 200 / 4 MiB, RDF previews to 1 MiB, serialized receipts to 2 MiB, potential statements to 100000 and RDF output to 16 MiB. These additions do not merge target graphs, authenticate reviewer identity independently, add multivalued references/shared-child identity or publish instance RDF to a portal.

## Reusable child-source drafts

`sodpub-target-relation-template-2` adds `definition.sourceResourceKey` and an exact `source` signature: identifier column names/positions/order, class set, IRI prefix and child key. Reference bindings and target signature retain the same strict checks as protocol 1. Source identifier bindings must also match current source columns. Unknown fields, missing/mismatched source signatures, unavailable properties/models and cross-dataset per-selection acyclicity are refused. Protocol 1 remains for primary sources; there is no implicit conversion between primary and child sources.

Choose both endpoint models and load their current context before importing. Matching structural signatures can be reused in another explicitly selected job, but job IDs, values, reviewers, decisions and approval are not transferred. Files remain strict UTF-8 JSON up to 1 MiB. Imported rules are preserved, previous preview/decision inputs are cleared and fresh checking/confirmation is required. Pending reads/imported drafts continue to protect workbench actions until completion, save or explicit discard.

Manual reference-column, property or rule edits also mark the relationship draft pending, for primary and child sources alike. They protect other workbench changes, dataset/model selection, history loading and removal before reviewer/rationale entry. Draft editing, fresh checking and revision-bound row explanations remain available. Save a deliberate acceptance/rejection or explicitly discard the draft before switching context. This guard creates no automatic decision and does not alter server review policies.
