# Reviewed named child resources

The editor now supports a [server checkpoint for unfinished child modeling](modeling-workbench-drafts.md), including hierarchy/presence, literal rules and notes before a passing preview. Exact current parent/history context is required for restore; previews and confirmation are cleared, and normal individual review remains mandatory. Current-input rescue downloads preserve their last known context even if source options become unavailable. Functional/browser/recovery checks remain deferred.

New confirmations use [stable parent-review context](nested-review-context.md), binding the exact primary review hash/index independently of unrelated relationship decisions. Earlier histories retain their original rules; reconfirm legacy ancestors before descendants when upgrading. Confirmed named children can now be selected as [targets in other local jobs](cross-dataset-child-targets.md) and [sources across jobs](cross-dataset-child-sources.md), with exact review/history and original-row evidence (functional tests deferred).

Implementation added to the local working tree on 2026-10-15. **No functional/regression tests were executed for this addition, following the maintainer's request.** Compilation and pending behavioral checks are recorded in the [implementation note](../research/nested-resources-implementation-2026-10-15.md). Examples describe intended behavior.

This implementation adds named child resources with optional explicit presence and up to three child levels. Each child has its own class and literal properties from the same retained ontology as the primary row model. It adds RDF assertions; it does not move existing parent literals, change CSV/CSVW or publish instance data to a portal. The [presence/template note](../research/nested-presence-implementation-2026-10-15.md), [conditional-child note](../research/conditional-children-implementation-2026-10-15.md) and [hierarchy note](../research/nested-hierarchy-implementation-2026-10-15.md) record subsequent source changes, also without functional tests.

## Scope and identity

- Up to three child levels and four active models overall, each mapping one to eight distinct positional columns. Different models may reuse columns; primary literal mappings remain independent. Each model has one parent, forming a bounded forest below primary row entities.
- Every child level inherits the primary source row's exact ordered identifier column/tuple, with a separately selected HTTP(S) prefix ending in `/`. Leading zeros and tuple ordering are preserved; no shared-child identity or cross-row entity merging is inferred.
- Without a presence rule, a child emits its parent-child statement/type in every source row where all ancestors are present, even if its own selected child cells are empty. Primary row entities always exist. Own presence criteria further restrict emitted children. Empty literals are omitted; required-value rules apply only to emitted children.
- The parent-child property must be an unambiguous explicitly declared `owl:ObjectProperty`. Its direct declared domain must match actual parent types on every row that emits a child, including conditional row classes; its direct range must match the selected child class. Missing/complex domains or ranges do not prove applicability. No subclass inference is applied.
- Child literal properties undergo the same datatype/domain/value-rule implementation as ordinary imported literal checks, using the child class and emitted child rows only. Datatypes derive from their checked ontology range, including supported temporal/restricted integer types. All selected required/unique/numeric/allowed-value/length/lexical rules must pass. Uniqueness remains per child column across emitted child rows, not graph-wide uniqueness. The existing check still requires at least one valid nonempty value in every mapped child column; an entirely empty column does not prove applicability.

The preview checks child identifiers, parent/child IRI overlaps and active sibling prefix conflicts. The final core exporter additionally rejects overlap with all rows of known separate target models referenced by active mappings, including unused target rows. This is bounded local collision detection, not global IRI uniqueness or a scan of external graphs. Child IRIs must remain within the existing 4096-character limit.

## Explicit child presence

The optional definition field accepts nonempty-column modes, explicit flat AND/OR conditions or [grouped/negated expressions](nested-presence-expressions.md). For the original nonempty modes, use `presence: { mode: 'any-nonempty' | 'all-nonempty', columnIndices: number[] }`. Select one to eight distinct zero-based column positions; their canonical order is ascending. Omitting the entire field preserves the original every-row behavior. Null, empty rules, repeated/out-of-range columns and unknown fields are refused.

- `any-nonempty`: create a child when at least one selected cell differs from the exact empty string.
- `all-nonempty`: create a child when all selected cells differ from the exact empty string.

Whitespace, `0`, `NA` and `null` are present lexical values. No trimming or replacement is performed. Presence columns need not be child literal assignments; using a column as a presence criterion does not itself publish its value. Root entities remain present on every source row, including rows without a child. Their isolation can therefore still fail an explicitly selected connectivity policy.

Presence is applied before child identity, link-domain and literal checks. Required/unique/value criteria apply only to emitted children. Every identifier example, datatype/constraint finding and duplicate `firstRow` is translated back to its original **one-based data-row number**, excluding the header. Reports retain full included/excluded counts, up to 20 excluded examples and a separate set of up to 20 excluded populated-row findings so late violations cannot be hidden by early empty rows.

**Acceptance and core export are blocked if an excluded row contains any nonempty mapped child value**, even if that column is also mapped elsewhere. The report shows affected rows, columns and total values. This prevents the rule from silently discarding a partly filled address. Prefer `any-nonempty` across address fields and explicit required-value rules to require a complete address once one exists. `all-nonempty` is allowed, but partly populated mapped rows require correction rather than being silently omitted. A selection producing zero children remains `needs-modeling` and cannot be accepted. No source cells are modified by these checks.

Models using earlier presence formats retain assessment methods 1/2/3 and their original report shapes, or method 4 with `parentKey`. Own expression presence uses method 5 directly under primary rows and method 6 with `parentKey`. All remain readable in the unchanged history/options schemas. Unchanged earlier definitions retain their context/assessment bindings. Current RDF generator 36 requires fresh export confirmation while preserving older receipts.

## Hierarchical parents and review dependencies

Omit `parentKey` to attach a model directly to the primary row entity. Otherwise select the key of an active, current accepted child model. Parent and descendant use the same retained ontology. Self references, cycles, missing parents and depth greater than three are refused. Changing an upstream parent is also refused if it would push an existing descendant beyond the depth bound. Models are materialized in stable topological order, preserving the original order among models at the same depth.

An emitted descendant requires every ancestor's presence and its own presence rule. Its object link starts from its **direct parent's IRI**, and its link domain is checked against that direct parent's emitted class. Root conditional types are used only for links whose actual parent is the primary entity; descendants do not inherit root classes. All levels still derive their identifiers from the same original source-row tuple. Ancestors undergo independent ontology/identity/value checks before a dependent model can pass.

Hierarchy reports retain depth, ancestor keys/classes/prefixes, the actual direct parent definition and full counts of source rows with absent ancestors. Excluded-row examples identify absent ancestor keys, including inherited absence. Nonempty mapped descendant values in any excluded row still block acceptance/export. Own numeric presence conditions remain inspected across **all original source rows**, including rows whose ancestors are absent; invalid nonempty numeric condition cells are not hidden by inheritance.

API assessments additionally bind every active ancestor's exact accepted record: key, one-based history decision index, SHA-256, actor and timestamp. The index makes repeated identical parent decisions distinguishable. History replay checks these bindings against the records active when the decision was made, and live validation recomputes them. Reconfirming or changing an ancestor makes dependent reviews stale even if RDF values are unchanged. Recheck/confirm ancestors before descendants. Existing descendant records/older export receipts are retained; they are not silently removed or updated.

Removal is permitted only for models with no active direct children. Remove descendants from the leaves upward or explicitly reparent/review them first. This guard applies in the API, history replay and frontend. Leaf removal uses the source history revision and remains available when source/model/ontology validation is unavailable. Options show each active model's depth and direct `dependentKeys`, plus `limits.maxDepth = 3` and `limits.maxModels = 4`.

Separately [reviewed additional child relationships](nested-relations.md) use their own history. A child-model decision conservatively invalidates those relationship bindings, while relationship decisions do not invalidate child model reviews. Removing a model retains its relationship history; stale relationships remain explicitly removable without the missing model. The hierarchy removal guard concerns direct hierarchy children, not these separately retained links.

## Text and numeric child-existence conditions

Use `presence: { mode: 'all-conditions' | 'any-conditions', conditions: [...] }` for one to four explicit criteria. Each criterion has a zero-based `columnIndex` and exactly one of:

| Criterion | Meaning |
| --- | --- |
| `equals: string` | Exact case-sensitive lexical comparison, including whitespace. A string may be empty and is limited to 500 UTF-16 units. An empty comparison string deliberately matches an empty cell. |
| `numericRange: { min?, max?, minInclusive?, maxInclusive? }` | The existing exact decimal interval implementation, with at least one string bound, inclusive by default and at most 500 characters per bound/value. No floating-point conversion, comma, exponent, special values or outer whitespace. Source spelling remains unchanged. |
| `nonempty: true` | Exact nonempty-cell criterion; whitespace and tokens such as `NA` are present values. |

`all-conditions` combines the criteria using AND; `any-conditions` uses OR. Different criteria may use the same column, allowing alternatives such as `status = active OR status = pending`. Equivalent duplicate criteria are refused after numeric-bound normalization. Criteria are canonically sorted by column and serialized predicate; summaries and finding indices refer to that canonical order. For nested groups/NOT, use the separate [expression format and editor](nested-presence-expressions.md), bounded to four node levels, eight condition occurrences and 24 nodes. Empty numeric cells are false at a criterion and can become true under NOT; malformed nonempty numeric values remain blocked in every branch.

Empty numeric cells never match and are counted separately. **Every invalid nonempty numeric condition value blocks acceptance and core export**, even when another AND/OR operand already determines the row's presence. All numeric conditions are inspected across all source rows; malformed cells cannot hide behind short-circuit matching. The report records full invalid-value/row counts, per-condition matches/empty/invalid counts and up to 20 original-row findings with column/condition indices and a 200-unit value preview with a truncation marker. Numeric syntax checks do not establish the substantive correctness of age or other measurements.

The earlier refusal of excluded populated child rows also applies to these criteria. Excluded-row examples and populated-row findings include each condition's true/false result, making the exclusion explainable. Literal and parent-link checks still apply only to emitted children; original data-row numbers, primary entities, collision checks and conservative statement budgets are preserved. No criteria are inferred from the ontology or automatically accepted.

## Guided workbench workflow

1. Complete CSV review, import the ontology and save a current parent row model.
2. In **Model nested RDF resources**, choose **Load child models and history**. Create a model key (1–32 lowercase ASCII letters/digits/hyphens), select the primary entity or an already current child model as parent, then explicitly select link property/child class and provide the separate prefix. Parent options exclude stale, cyclic and excessively deep configurations.
3. Add one to eight child literal columns and properties. Expand each column's rules to configure existing required, unique, length, character, numeric and allowed-list criteria. Keep **In every source row**, select any/all nonempty columns or define one to four flat AND/OR conditions or a bounded grouped/negated expression. A portable model template can fill these inputs as a draft. Switching between nonempty-column and condition modes starts a new draft criterion set.
4. Choose **Check child model**. Inspect emitted/omitted child counts, condition matches/exclusion explanations/numeric findings, any omitted populated-row refusal, direct link checks, parent type failures, child IRI issues, overlapping IRIs/sibling prefixes, up to five actual parent-child IRI pairs and each child literal's datatype/rule findings.
5. Enter reviewer and rationale and explicitly confirm acceptance or rejection. An invalid model cannot be accepted. An active key can be updated with a new checked acceptance; remove it before rejecting a replacement. Keys cannot be renamed while editing a retained model.
6. Reload the RDF preview. Inspect child counts, classes, property/datatype/rule summaries, actual IRI examples and confirming actors/times before confirming the local RDF export. A nested-only export is supported without a primary literal assignment or row relationship.
7. Refresh the evidence ZIP after decisions/exports. The existing whole-directory ZIP/checksum workflow includes the retained nested review file and generated export receipt; this inclusion was inspected in source, not exercised in a container/test run for this change.

Pending child-model edits participate in the existing workbench dirty-state guard and block other modeling/export actions. Discard them before switching models or loading a new context. Changed model/data/import/review context invalidates a preview token. The active model then requires explicit renewed acceptance or removal.

## Example

Use [nested-addresses.csv](../../examples/datasets/nested-addresses.csv) and [nested-addresses.ttl](../../examples/ontologies/nested-addresses.ttl). Preserve the CSV values and zeros during review.

Save the parent model with identifier `id`, class `https://example.org/sodpub/nested#Person` and prefix `https://example.org/people/`. Define key `address`, link `ex:hasAddress`, child class `ex:Address` and prefix `https://example.org/addresses/`. Select `street` (column index 2) with `ex:street`, and `postcode` (index 3) with `ex:postcode`. The [API definition example](../../examples/entity-models/address.json) also selects required street/postcode values and five ASCII-digit postcode spelling.

The expected links include `https://example.org/people/001` to `https://example.org/addresses/001`, with street/postcode literals on the address subject and postcode `01234` unchanged. With only this nested model, expected output has two primary subjects, two child subjects and ten statements. `name` is excluded unless separately reviewed as a parent literal property. These expectations have not been executed as tests. The five-digit rule does not establish a geographically valid postcode.

The definition JSON is the `definition` object for the nested API. It is not a literal-rule-template file and is not loaded by the literal rule import widget.

## Decisions, history and stale removal

Decisions are retained at `metadata/nested-resource-reviews.json` using schema `sodpub-nested-resource-reviews-1`. Each record stores canonical definition, actor, rationale, time, source/CSVW hashes, parent definition/import, context revision and checked assessment. Local actor labels are not independently authenticated identities.

The history holds at most 50 decisions/4 MiB; options show the latest 20 plus active models. Oversized or damaged history is refused rather than discarded. New decisions use a same-directory temporary file and rename under the source metadata lock. They mark the ZIP stale and do not edit publication-approval records.

Saved active models bind to the current parent/data/CSVW/import/review context. This is conservative: even review-history changes without different RDF values can require rechecking. Recorded assessments are recomputed and compared before treating a model as current. Repeating a model acceptance records another decision; it is not an idempotent export retry.

If the primary source/model/ontology becomes unavailable, options preserve readable history and mark active models stale/unassessable. Explicit leaf removal uses the retained key and source history revision and does not need the missing parent context; remove or reparent direct children before removing an ancestor. A removal preserves the previous model/source snapshot in history and does not delete old RDF receipts. The review's `source.parentDefinition` remains the primary row-model snapshot; `assessment.hierarchy.parentDefinition` identifies the actual direct parent for deeper models.

## Export integration and limits

RDF generator `sodpub-instance-rdf-36` independently rechecks topology/ancestors, inherited/own presence, all numeric condition cells, omitted populated-row refusal, direct ontology applicability and unchanged literals. Its total potential-statement budget conservatively includes primary types, existing assignments/relationships and `all source rows * (2 + child literal count)` for every child model, including rows excluded by presence. Existing 100,000-potential-statement and 16 MiB Turtle limits still apply; no partial export is retained on failure.

The preview keeps `subjects` as primary subjects and adds `nestedSubjects`, `allSubjects` and `nestedResourceModels` when applicable. Presence-enabled or hierarchical models include `presenceReport` with emitted/omitted counts and original-row examples. Deeper models also retain `hierarchy` with depth/direct parent/ancestor summaries, and compact confirmation evidence includes `ancestorReviews`; these are displayed in the frontend and retained in receipts. Literal/reference counts include only emitted child literals/parent-child links; skipped child cells do not inflate the omitted-empty-literal count. Child-only mapped columns are no longer listed as excluded; primary literal and relationship tables retain their own scope.

All actual parent-child links at every level participate in combined source graph cycle, incoming-source and weak-connectivity analysis/policies. Child resources may themselves have children through `parentKey`; separately [reviewed additional child relationships](nested-relations.md) now support same-row/identifier links in both directions between primary and child entities and between children. With no additional links between trees, separate root/child trees remain separate weak components. Incoming-source maximum zero rejects child links like other object references.

Export revisions bind the complete nested history hash. Receipts retain child model summaries, canonical rules and confirmation/source snapshots plus assessment hashes. Changed/rejected/removed nested history invalidates current downloads conservatively. Old receipts remain unchanged; generator changes require fresh current exports. Retained-history downloads use the existing independent revalidation.

Preview assessment is limited to 512 KiB; accepted/rejected review requests enforce the same cap. The overall RDF preview remains limited to 1 MiB. History and preview limits may be reached before the maximum model/column counts when many large rules are selected.

## API

All routes require `data-steward` or `admin`, a completed CSV review and `Cache-Control: no-store` responses. Locks coordinate one API process only.

| Route | Behavior |
| --- | --- |
| `GET /api/jobs/:jobId/nested-resources/options` | Return schema `sodpub-nested-resource-options-1`, current preview `revision` or null, separate `historyRevision`, parent context/options, active models with stale flags and recent history. Reading creates no evidence file. |
| `POST /api/jobs/:jobId/nested-resources/preview` | Accept current `revision` and `definition`. Return canonical assessment and `assessmentRevision`; failed checks stay inspectable. No persistence. |
| `POST /api/jobs/:jobId/nested-resources/explain-row` | Recheck exact full preview/assessment bindings and explain any original one-based data row, with own/ancestor rules and bounded cell/node/numeric findings. At most 64 KiB; no decision/ZIP mutation. |
| `POST /api/jobs/:jobId/nested-resources/review` | For acceptance/rejection: require exact preview `revision`, `assessmentRevision`, `definition`, action, actor/rationale and confirmation. For removal: require `historyRevision` as `revision`, retained `key`, action `removed`, actor/rationale and confirmation, without definition/assessment token. |

Primary-parent models use `sodpub-nested-resources-1` without presence, version 2 with nonempty-column presence and version 3 with flat AND/OR conditions. Legacy-presence models with `parentKey` use version 4; own expression presence uses version 5/6 without/with `parentKey`. Options expose the separate expression budgets under `limits.presenceExpression`. Changes to context/tokens or unavailable current ancestors return 409; invalid definitions/topology, failed acceptance and limits return 400. More than three child levels, deeper/larger expression trees, blank nodes, multivalued references, shared-child identity, RDF collections, target-graph copying, OWL inference and portal instance publication remain outside this scope.

## Portable model drafts and optional-address example

The editor imports/exports UTF-8 JSON using schema `sodpub-nested-resource-template-1` with exactly `schemaVersion` and `definition`. The canonical definition includes key, class, parent link, prefix, positional literal assignments/rules and optional presence. It contains no dataset identity, source values, ontology bytes, actors, review tokens or approval. Files/text/serialized downloads are bounded to 1 MiB; malformed UTF-8, unknown fields, invalid policies and out-of-range positions are refused without replacing the prior draft. During file loading, other edits, checks and saves are blocked; obsolete loads cannot overwrite a changed context. When editing a retained model, imported keys must match its key. Import clears the previous preview/confirmation and reviewer inputs; a new current server assessment and explicit decision are required. Loaded class/property IRIs missing from the current selectable ontology options stay visibly labeled, with a blocking list before preview; no automatic replacement is made. Ambiguous object/datatype/annotation properties are excluded from parent-link choices. The server independently rechecks definitions on every assessment/decision/export.

Import the [optional-address CSV](../../examples/datasets/optional-addresses.csv) and the existing [address ontology](../../examples/ontologies/nested-addresses.ttl). Confirm a `Person` parent model using `id` and a separate people prefix, then load [the optional-address template](../../examples/entity-models/optional-address-template.json) in the child editor. Inspect positional columns against this CSV before checking. Its `any-nonempty` rule uses street/postcode, and its literal rules require both, with five ASCII digits for the postcode.

Intended outcome with no primary literal/relationship mappings: three primary people, two address children (original data rows 1 and 3), one omitted child (row 2) and eleven triples. `01234` and `00001` stay strings; Bob's primary entity remains. Removing Carol's postcode would make row 3 fail required values under `any-nonempty`; switching to `all-nonempty` would instead block the omitted street value. These are intended examples, not executed test results.

The older [address.json](../../examples/entity-models/address.json) remains a raw API definition for the unconditional example; it is not a template envelope. To use a raw definition in the template widget, wrap it in the documented schema/definition structure. Imported IRIs and positional columns are drafts for the selected dataset; the server independently checks the current ontology and all applicable values.

Templates can retain `parentKey`, but do not import ancestors or their decisions. Import/review ancestors first, then dependent templates. Missing/stale parents remain visibly labeled and block preview until explicitly corrected or reconfirmed.

## Conditional-address example

Use [conditional-addresses.csv](../../examples/datasets/conditional-addresses.csv), the same [address ontology](../../examples/ontologies/nested-addresses.ttl) and a `Person` parent model using `id` and the people prefix. Import [conditional-address-template.json](../../examples/entity-models/conditional-address-template.json) as a child draft. These column positions differ from the earlier optional-address CSV: street/postcode are now indices 3/4. Always inspect the loaded column selections.

The template uses AND for `status = active`, `age >= 18` and nonempty street. Required child literals demand street and a five-ASCII-digit postcode. Intended result without primary literal/relationship mappings: five primary people, two address children (original data rows 1 and 4), three excluded children and thirteen triples. The empty age on row 5 is a nonmatch, not a malformed number. Leading zeros in identifiers/postcodes remain unchanged.

Changing row 4's age to `65x` should block acceptance/export with an original-row numeric finding; this also applies if its status is changed to `inactive`. Changing its status alone to `inactive` should block the omitted nonempty address values. An OR alternative can use `any-conditions` with `{ columnIndex: 1, equals: 'active' }` and `{ columnIndex: 2, numericRange: { min: '65' } }`; on the provided data it is intended to select the same two rows. These are intended behavior examples, not executed test results.

## Three-level geography example

Start a new job with the synthetic [nested-geography CSV](../../examples/datasets/nested-geography.csv), import [nested-geography.ttl](../../examples/ontologies/nested-geography.ttl) and confirm a `Person` primary model using `id` and the people prefix. Keep the synthetic identifier/postcode spelling. No primary literal assignment is needed.

Review these templates individually, in order:

1. [Optional address](../../examples/entity-models/optional-address-template.json): key `address`, primary parent, street/postcode at indices 2/3, any-nonempty presence and required literals. The existing template's positions also fit this seven-column CSV.
2. [Geolocation](../../examples/entity-models/geolocation-template.json): key `geolocation`, `parentKey: address`, `Address → hasGeo → Geo`, latitude/longitude at indices 4/5, own any-nonempty presence and required exact decimal ranges [-90, 90]/[-180, 180].
3. [Reference system](../../examples/entity-models/reference-system-template.json): key `reference-system`, `parentKey: geolocation`, `Geo → hasReferenceSystem → ReferenceSystem`, required CRS code at index 6 and explicit allowed value `EPSG:4326`. Without its own presence rule it follows the geolocation's inherited presence.

Inspect each direct-parent IRI pair, ancestor decision indices/hashes and original-row findings before confirming. Intended output with no primary literal/relationship mappings: three primary people, six child entities (two at each child level), nine entities overall and twenty-five triples. Bob (original row 2) retains only his primary entity; empty descendant cells do not add omitted-empty-literal counts. The address/geo/reference-system IRIs for row 1 retain suffix `001` under their separate prefixes. `name` stays excluded unless separately reviewed.

These are separate named reference-system resources per source row, not an inferred globally shared CRS entity. The example performs no CRS lookup, coordinate transformation or geospatial validity assessment. With no links between primary rows, the source graph has three weak components including Bob; explicitly requiring connectivity should block export. Reconfirming `address` requires renewing `geolocation` and then `reference-system`; removal proceeds in the opposite order. Populating Bob's coordinate or CRS cells without the necessary ancestor should block the corresponding dependent model's acceptance. These examples describe intended behavior, not executed tests.
