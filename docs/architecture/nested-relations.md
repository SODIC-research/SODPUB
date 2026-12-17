# Reviewed additional relationships involving child resources

Unreleased [explicit JSON-array references](multivalued-references.md) now add multiple target tuples to column-reference mode for supported primary/child endpoints. Zipped composite components, original row/item findings, review/draft bindings and local RDF generation share the decoder. Same-row mode refuses list encoding. Functional/browser/equivalence checks remain deferred; existing single-reference methods below remain available.

An account-scoped [unfinished relationship checkpoint](modeling-workbench-drafts.md) now retains primary/child endpoints, property/reference choices, rules and notes. Restoration requires the current options revision over validated child/ancestor models and relationship history, resets preview/confirmation/removal intent and still needs a new individual review. Functional/browser/recovery checks remain deferred.

Implemented in the local working tree after source version 1.144.2. **Functional/regression tests are deferred at the maintainer's request.** The [initial implementation note](../research/nested-relations-implementation-2026-10-15.md) and [primary-source extension note](../research/primary-child-relations-implementation-2026-10-15.md) record compilation separately; examples describe intended behavior.

This adds separately reviewed object-property links between primary row entities and confirmed [child resources](nested-resources.md), or between emitted children, in the **same dataset**. Both directions support same-row and cross-row identifier references. It does not change child model definitions, create target entities, copy target graphs or publish instance data to portals.

## Definition and resolution

A definition contains `key`, optional `sourceKey` and `targetKey`, `propertyIRI`, `reference` and optional `referencePolicy`. Keys use the existing 1–32-character lowercase model-key syntax. Omit an endpoint key to select primary row entities; a supplied key selects a current child model. At least one endpoint must be a child: missing both keys, empty strings and null are refused. Use the existing row-relationship workflow for primary-to-primary links. Models use the same retained ontology. The property must pass the existing unambiguous object-property and direct domain/range checks; subclass inference is not applied. Primary types are checked on the actually resolved source and target rows, including additional/conditional classes. The preview displays unconditional classes and conditional rules for both endpoints.

| Reference | Behavior |
| --- | --- |
| `{ "mode": "same-row" }` | Resolve the target emitted for the same original source row, using its preserved ordered identifier tuple. A missing child target is unresolved even without `required`; this mode does not silently omit an absent target. |
| `{ "mode": "columns", "columnIndices": [...] }` | By default resolve one exact lexical identifier tuple from explicitly ordered source columns. Choose exactly one distinct column per primary identifier component (one to four). Leading zeros and tuple order are preserved. Explicit `referencePolicy.referenceValues: "json-arrays-1"` instead zips arrays into multiple tuples; no automatic splitting or IRI conversion. |

Only emitted source entities participate in reference rules: all original rows for primary sources, or the rows that emit the selected child for child sources. A primary source may reference another row's child even if it has no child of its own. Targets comprise all actually emitted target entities, including unused targets. Entirely empty column-reference tuples may be omitted unless required. Partly empty, malformed or unknown tuples and tuples naming rows whose target child is absent block acceptance. **Nonempty selected reference cells beneath an absent source child also block acceptance/export**, with original row/column findings. No values are rewritten.

The core reuses the existing row-reference inspection on scoped in-memory views and translates every source row, target row, duplicate first row, cycle finding and unused/cardinality target finding back to the original one-based data-row number, excluding the header. Same-row derived reference fields exist only in memory; source CSV/CSVW and user mapping positions stay unchanged. Child-source reports retain method `sodpub-nested-relations-1` and their original shape/context bindings. Primary-source reports use `sodpub-nested-relations-2`. Both retain the underlying applicability policy version. No stored decisions are migrated or rewritten.

## Explicit reference rules

Existing required, forbidden-self, unique-target, target-coverage and inclusive target-cardinality rules apply to this exact selection. Coverage/cardinality include emitted unused targets; absent target children are not counted as target instances. Missing source children do not create required-reference obligations, but populated omitted source references remain blocked. For primary sources, `required` includes every original data row, even rows without their own children. Same-row primary-to-child links consequently require an existing target child in every row regardless of `required`; use optional column references to omit genuinely absent links.

Per-selection `acyclic` is available only when both `sourceKey` and `targetKey` select the same child model. Default single references use the existing one-outgoing traversal; explicit list mode uses the shared strongly connected component analysis for multiple outgoing links. Cycles between different properties/models and hierarchy links are inspected by the combined RDF graph and governed by an explicitly selected joint export policy. RDF may contain cycles when no policy forbids them. Same-row self links are explicit and remain subject to forbidden-self/cycle criteria.

Up to eight relationships may be active. A selection is identified by source, target, property and reference mode/ordered columns; an identical selection under a second key is refused even if its policy differs. Updating the retained key requires a new preview/acceptance. An active relationship must be removed before rejecting its replacement.

## Guided workflow and retained evidence

1. Finish CSV review, import the ontology and confirm the primary/child models, including ancestors. All active child models must be current before a relationship context becomes available.
2. Open **Additional relationships involving child resources**, load options/history and choose a new or retained relationship key.
3. Select a primary/child source, primary/child target and object property, keeping at least one child endpoint. Choose same-row or ordered reference columns and configure any explicit reference rules.
4. Check the relationship. Inspect emitted source/target counts, direct domain/range results, missing/empty references, original-row examples, absent-source refusals and rule findings.
5. Enter reviewer/rationale and explicitly accept or reject the exact assessment. Failed/duplicate selections cannot be accepted. Pending inputs/requests block other workbench model/export actions.
6. Reload RDF preview, inspect the retained relationship report and confirming actor/time, select any joint graph policies, then explicitly confirm generation. Refresh the evidence ZIP after decisions/exports.

History is retained at `metadata/nested-relation-reviews.json`, schema `sodpub-nested-relation-reviews-1`: canonical definition, source/CSVW hashes, primary model/import, complete child-review-file hash, context revision, assessment, actor, rationale and timestamp. Actor labels are not independently authenticated identities. Limits: fifty decisions, 4 MiB history, latest twenty displayed and eight active selections. Preview/decision assessments are bounded to 512 KiB. Damaged/oversized history is refused; missing history is read without creating a file.

Every decision uses the source metadata lock, a same-directory exclusive temporary write/rename and ZIP-stale marking. No publication approval or CSVW state is changed. Locks coordinate one API process only. The complete child-model history hash is a conservative dependency: **any child-model decision, including a rejection or unchanged reacceptance, requires relationship reconfirmation**. Root/source/import context changes also invalidate reviews. Unrelated child-model edits cannot silently leave relationships current.

Options retain readable history when current models are unavailable. Source-owned removal uses only the retained relationship key, history revision, actor/rationale and explicit confirmation; it does not require a current source child or target model. Removing a child model preserves related relationship history but makes active links stale/unassessable until reconfirmed or explicitly removed. Relationship changes do not invalidate child model approvals, avoiding circular review dependencies.

## RDF integration

Generator `sodpub-instance-rdf-36` independently checks child topology/presence/values and each relationship before creating triples. Links are emitted only between resolved existing instances. They participate in combined cycle, distinct-incoming-source and connectivity checks alongside primary relationships and hierarchy links. Cycle findings retain the relationship key and any child source/target keys. A primary endpoint has no child key.

The total 100,000-potential-statement budget adds `all source rows * active additional relationships` conservatively; the existing 16 MiB RDF and 1 MiB preview bounds remain. Reports add `nestedRelations` and compact `nestedRelationEvidence`; the complete relationship-history hash binds export revisions and current downloads. `emittedRelations` includes these resolved links and `omittedEmptyReferences` includes optional empty tuples only for emitted source entities. Explicit reference columns are treated as used mapping columns; same-row mode introduces no persisted columns.

Old export receipts stay unchanged; generator 36 requires a new current export. A changed/rejected/removed relationship decision invalidates current exports conservatively. Current downloads recompute source/model/reference/policy checks. Existing whole-job ZIP/checksum source code includes metadata review files and export receipts; no new ZIP/container workflow was executed for this addition.

## Portable relationship drafts

The editor now imports and downloads complete relationship drafts under **JSON relationship templates**. Format `sodpub-nested-relation-template-1` contains only `schemaVersion`, `definition`, `identifierColumns` and `referenceColumns`. The definition retains endpoint keys, reference mode/ordered columns, property and explicit reference rules. Bindings contain zero-based `columnIndex` and the exact current column `name`, preserving identifier/reference component order. Same-row drafts have an empty `referenceColumns` list but still bind the primary identifier columns. Actor labels, decisions, hashes, ontology bytes and source cells are not included.

Files are limited to 1 MiB, decoded as strict UTF-8 and checked for known schema/fields, valid definitions and matching identifier arity. Identifier/reference names, positions and order must match the current model exactly; unrelated columns may differ. There is no automatic remapping by header name. Renamed/reordered columns require rebuilding the draft explicitly. Referenced child keys and the unambiguous object property must be available in the loaded context; their semantic applicability is established by the fresh preview, not by matching names alone.

For an already retained relationship, a template cannot change its key. Importing an active key into a new draft is refused until that retained relationship is explicitly selected for editing. Other invalid files leave all existing draft, preview and reviewer inputs intact. Successful imports replace the relationship draft and clear preview, actor/rationale and confirmation; check again before explicitly saving. Import/download do not write a decision, source CSV/CSVW or ZIP evidence. The eventual reviewed decision retains the resulting canonical definition, rather than the portable file or its name.

File loading blocks competing edits, previews, saves, switches, removals and workbench model/export actions. Job/authorization/model-context changes and unmounting discard late file-read results. These browser guards and parsing behaviors await functional/regression tests; see the [template implementation note](../research/nested-relation-templates-implementation-2026-10-16.md). Draft transfer alone changes no assessment/history schema or RDF generator policy; current RDF generation is version 36.

Importable examples:

| Template | Dataset/ontology | Draft |
| --- | --- | --- |
| [nearby-geo-template.json](../../examples/entity-models/nearby-geo-template.json) | The child-source example below | `geolocation → geolocation`, eighth column `nearby_geo_id`, forbidden self references and per-selection acyclicity. |
| [geo-person-template.json](../../examples/entity-models/geo-person-template.json) | The child-source example below | `geolocation → primary`, same original row, required and forbidden-self rules. |
| [primary-geo-template.json](../../examples/entity-models/primary-geo-template.json) | The primary-source example below | `primary → geolocation`, eighth column `preferred_geo_id`, forbidden self references, unique targets and complete coverage. |

These envelopes differ from raw `*-relation.json` API definitions, which remain available for direct requests/manual entry. Confirm the primary and child models first; imports only fill one relationship draft and require individual review. Functional outputs described below remain intended examples, not executed results.

## API

All routes require a completed CSV review and `data-steward`/`admin`, with no-store responses.

| Route | Behavior |
| --- | --- |
| `GET /api/jobs/:jobId/nested-relations/options` | Schema `sodpub-nested-relation-options-1`; current preview revision or null, separate history revision, model/property/column context, active stale flags and latest decisions. |
| `POST /api/jobs/:jobId/nested-relations/preview` | Current revision and definition; return canonical assessment and exact assessment revision without persistence. |
| `POST /api/jobs/:jobId/nested-relations/review` | Accept/reject: exact preview/assessment revisions, definition, action, actor/rationale and confirmation. Remove: history revision as revision and retained key, without definition/assessment revision. |

Changed context/tokens return 409. Invalid selections, failed acceptance, capacity limits and damaged evidence return 400. Accepted/rejected/removed decisions emit local audit event `nested_relation.reviewed`.

## Example

Start a new job with [nested-relations.csv](../../examples/datasets/nested-relations.csv) and [nested-relations.ttl](../../examples/ontologies/nested-relations.ttl). Confirm the same primary `Person` model and address/geolocation/reference-system templates as in the [three-level example](nested-resources.md#three-level-geography-example). The extra reference column does not change those template positions. No primary literal/relationship mappings are needed.

In the new editor, reproduce [nearby-geo-relation.json](../../examples/entity-models/nearby-geo-relation.json): source/target `geolocation`, property `nearbyGeo`, column reference index 7, forbidden self references and per-selection acyclicity. Intended result: Alice's geolocation in original row 1 refers to Carol's in row 3; Carol's empty reference is optional and Bob's absent source has empty reference cells. With the three child models, output is intended to have nine entities and twenty-six triples, one more than the hierarchy-only output.

Optionally also reproduce [geo-person-relation.json](../../examples/entity-models/geo-person-relation.json): source `geolocation`, primary target, property `describesPerson`, same-row reference, required and forbidden-self rules. Two geolocations explicitly refer to their own primary people; different subject IRIs mean these are not self links. Intended combined output has twenty-eight triples. These back links close paths through the hierarchy, so explicitly selecting joint acyclicity should block generation even though the nearby-geo selection alone is acyclic. Bob remains isolated without another link.

Adding Bob's reference without a geolocation should trigger the absent-source refusal. Naming `002` from Alice's geolocation should be unresolved because Bob has no target geolocation. Adding Carol → Alice should fail the selected per-relationship acyclicity rule. These are intended examples, not executed tests. The linked raw API definitions support direct requests/manual entry; the corresponding importable envelopes are listed under portable relationship drafts above.

## Primary-to-child example

Start a new job with [primary-child-relations.csv](../../examples/datasets/primary-child-relations.csv) and [primary-child-relations.ttl](../../examples/ontologies/primary-child-relations.ttl). Confirm primary class `Person` with identifier `id` and the same three child templates from the geography example. The first seven column positions are unchanged; no primary literal or ordinary row-relationship assignments are needed.

Reproduce [primary-geo-relation.json](../../examples/entity-models/primary-geo-relation.json) in the editor or import [primary-geo-template.json](../../examples/entity-models/primary-geo-template.json): primary source, target `geolocation`, property `preferredGeo`, reference column index 7 (eighth displayed column), forbidden self references, unique targets and complete target coverage. Both omit `sourceKey`; the `*-relation.json` file is a raw API definition, while `*-template.json` has the importable envelope and column bindings.

Intended links are Alice's primary entity in row 1 → Carol's geolocation in row 3 and Bob's primary entity in row 2 → Alice's geolocation in row 1. Bob has no child of his own but remains a valid primary source. Carol's empty reference is optional. All two geolocations are referenced once by this selection. With the three child models, the intended output contains nine entities and twenty-seven triples, including two additional links and one omitted empty reference. The combined graph should be connected and acyclic; a joint incoming-source maximum of one should fail because each geolocation also has its hierarchy parent as a source.

Selecting required references should block Carol's empty reference. Switching to same-row mode should report Bob's missing target child, even with required disabled. Changing Alice's target identifier to `002` should report a missing target geolocation. These expected outcomes are not executed test results. Same-row references cannot silently filter primary sources by child presence.

Primary-source links to children in other jobs are now implemented through the [cross-dataset child-target workflow](cross-dataset-child-targets.md), with functional tests deferred. Reviewed [child sources across datasets](cross-dataset-child-sources.md) are also implemented with functional tests deferred. Multiple references per cell, arbitrary external IRIs, shared-child identity/merging, automatic inverse relations, OWL inference, target graph copying and portal instance publication remain open.
