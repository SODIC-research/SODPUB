# Reviewed row subject model

An Unreleased [combined model overview](modeling-overview.md) now connects primary/child entities, literal assignments and relationships, with explicit local-check versus retained-only evidence scopes and existing-editor navigation. It is read-only, not an RDF/export/approval gate. Functional/browser/equivalence verification remains deferred.

Unreleased extension: [named local RDFS hierarchies](ontology-hierarchies.md) are an explicit retained-import choice. Selected row classes remain explicit; applicability checks may establish parent domain/range classes from that import's named hierarchy. RDF exports still emit only reviewed classes. Direct-only statements and earlier test coverage below describe default imports; new hierarchy-mode tests are deferred.

The editor now supports an account-scoped [unfinished model checkpoint](modeling-workbench-drafts.md) and exact-job JSON resumption. Preserve identifier order, class rules, incomplete bounds, prefix and notes without applying them. Restoration requires the current model/source/catalog context, resets preview/confirmation and leaves the normal explicit model review intact. Functional/browser/recovery checks remain deferred.

The connected literal, same-dataset row-relationship and cross-dataset relationship editors now also use this checkpoint mechanism. Direct forms bind their current options revisions. Cross-dataset drafts bind source input only: restoration keeps choices/notes, clears paired evidence and requires an explicit live source/target context load followed by a fresh assessment. See [resumption and target limits](modeling-workbench-drafts.md#resuming-direct-mappings-and-cross-dataset-choices).

For conditional types, see [simple conditional classes](conditional-row-classes.md) and the new [grouped/negated expression workflow](primary-row-class-expressions.md), including reusable JSON drafts and numeric validity guards. Expression functionality is compiled with functional tests deferred.

Implemented in the working tree after source archive 1.144.2. The model defines one entity per CSV data row, identified by one column or an ordered combination of two to four columns and assigned up to four explicitly declared uniform or conditional classes from the same retained ontology. Saving this definition does not change CSVW or publication approvals. The separate [property review workflow](imported-property-review.md) applies imported properties to CSVW and invalidates approvals; [instance RDF export](instance-rdf-export.md) generates local RDF from the reviewed model and imported assignments.

## Workbench

1. Complete CSV review and [import an ontology](ontology-import.md) containing a named class, for example [records.ttl](../../examples/ontologies/records.ttl).
2. Open **Row and entity model** and load the available columns and classes.
3. Select the first identifier column by position. Optionally use **Add identifier component** to add up to three further, distinct columns in the required order. Select the class from the imported source and enter an HTTP(S) prefix ending in `/`, for example `https://example.org/records/`. Changing the first column clears additional components; removing a component preserves the order of the remaining ones.
4. Optionally use **Add another class** for up to three further classes from the same import. All selected types apply to every row. Changing the primary class resets the additional selection. Check the model. Every data row is checked; the preview reports counts, up to 20 affected row numbers and up to five subject IRIs. Data row numbering starts at 1 and excludes the header. Quoted multiline records count as one row.
5. Enter reviewer and rationale, confirm and save. Refresh the ZIP to include the model and review history.

Unsubmitted model edits participate in the workbench's leave/switch warning and block object-storage export. Explicit discard/reload asks before replacing edits. This form has no browser draft recovery. Reopening a saved model restores its definition but requires new reviewer inputs and confirmation before another save.

## Identifier construction

Identifiers retain exact improved-CSV strings regardless of inferred datatype: `001` and `1` remain distinct. The prefix is URL-normalized; the identifier is percent-encoded as one path segment and appended. `a/b` becomes `a%2Fb`, while literal `%2F` becomes `%252F`. Previewed addresses are never fetched.

For composite identifiers, each component is separately encoded and the segments are joined with `/` in the explicitly reviewed order. `001` + `01` becomes `001/01`; `a/b` + `c` becomes `a%2Fb/c`, distinct from `a` + `b/c` (`a/b%2Fc`). A slash already present in a component is never interpreted as a separator. Component values can repeat; the whole tuple must be unique. Reordering components changes entity identity and requires a new review. Existing single-column definitions retain exactly their former definition shape and IRI construction.

Try [composite-records.csv](../../examples/datasets/composite-records.csv) with [records.ttl](../../examples/ontologies/records.ttl), class `https://example.org/sodpub/records#Record`, first column `municipality` and second component `recordId`. The three subjects end in `001/01`, `001/02` and `002/01`. Choosing either identifier column alone fails uniqueness.

Empty components, duplicate identifiers/tuples, surrounding whitespace, ASCII control characters and components `.` or `..` prevent saving. Values are not trimmed or repaired. Findings/counts describe affected rows, not the number of invalid components. IRIs are limited to 4096 characters in total, prefixes to 2000. Prefixes cannot contain credentials, query strings, fragments, whitespace or backslashes. Empty datasets are invalid. Column identity uses zero-based position, including when source labels were duplicated.

The model requires at least one declared class. It does not establish that the selected types are substantively correct. A [bounded property check](ontology-property-check.md) checks direct domains and literal values; [explicit property review](imported-property-review.md) applies imported properties to CSVW and supports composite subjects. [Row relationships](row-relations.md) support single-column and composite identifiers: assign one reference column to each identifier component in the reviewed order. Whole tuples resolve to the existing target row IRIs; partially empty references cannot pass. The UI also allows obsolete relationships to be removed. A first [named child-resource workflow](nested-resources.md) now adds up to three child levels with inherited/own nonempty/flat/grouped/negated presence, bound ancestor reviews, reusable drafts and tests deferred. Grouped/negated primary-row classes and portable rule drafts are implemented in the [expression workflow](primary-row-class-expressions.md), with functional tests deferred. OWL inference, nesting beyond three child levels and larger expressions remain open. Reviewed [child sources across jobs](cross-dataset-child-sources.md) are now implemented with tests deferred. Primary-source links to accepted child targets in other jobs are implemented in the [cross-dataset workflow](cross-dataset-child-targets.md), with tests deferred. Separately [reviewed child relationships](nested-relations.md) now support primary-to-child, child-to-primary and child-to-child identifier or same-row links, with tests deferred. Previously lost leading zeros cannot be reconstructed.

## Multiple classes

The primary class remains `classIRI` for compatibility. Optional `additionalClassIRIs` contains one to three distinct additional classes declared in the same `ontologyImportId`. Omit this field for a single-class model. Empty arrays, duplicates, repeating the primary class and classes declared only in another import are rejected. Additional classes are sorted canonically because their order carries no meaning. Adding types leaves subject IRIs unchanged.

Every named domain must be proven by the reviewed source class set; every named object-property range must be proven by the target class set. Default imports require direct membership; optional [named-RDFS mode](ontology-hierarchies.md) can use local subclass paths and parent-property requirements. Multiple declarations are all required, not alternatives. Optional [conditional row classes](conditional-row-classes.md) extend the uniform selection with exact column-value or numeric-range rules and per-row domain/range checks. No disjointness/OWL consistency checking or cross-import merging is implemented. Human review must assess whether the combined types are appropriate.

Multiple-class models use policy `sodpub-row-subject-model-3` with either single or composite identifiers. Single-class models preserve their previous policies and report shapes. The RDF exporter emits one `rdf:type` per selected class and includes all types in its statement limit. Type changes require fresh model confirmation and rechecking/removing dependent relationships. Active literal assignments must be removed before changing a row definition.

Try [record-relations.csv](../../examples/datasets/record-relations.csv) with [multi-class-records.ttl](../../examples/ontologies/multi-class-records.ttl): select `Record` as the primary class, `Identified` and `Linked` as additional classes, identifier `id` and an HTTP(S) IRI prefix. Check/apply `identifier` to `id`, then check and accept `relatedRecord` for `relatedId` (`relatedid` after accepted header normalization). The RDF export has three types per row, identifier literals and accepted links. Apply literals before reviewing relationships because CSVW changes invalidate relationship evidence.

## Conditional classes

Use **Add class rule** to select a condition column, exact text comparison or numeric range, and additional class from the same import. Preview all-row match counts and the actual classes beside each example IRI. Rules are restored on reload. Each rule can combine up to four distinct column conditions with AND; separate rules act as alternatives. All condition positions are canonically sorted and restored in that order. At most eight rules and four distinct classes across the entire model are allowed. Empty text comparisons match empty cells; numeric conditions never match empty or invalid numbers. The [numeric policy](numeric-class-rules.md) compares exact decimal digits and reports invalid cells without changing CSV values or identifiers. See the [complete workflow and limits](conditional-row-classes.md).

## API and evidence

All endpoints require completed CSV review and data-steward or admin authorization when authentication is enabled. Responses use `Cache-Control: no-store`.

| Endpoint | Behavior |
|---|---|
| `GET /api/jobs/:jobId/row-subject-model` | Available columns/classes, current reviewed model, staleness, review count and state revision. |
| `POST /api/jobs/:jobId/row-subject-model/preview` | Accept `columnIndex`, optional ordered `columnIndices`, `iriPrefix`, `ontologyImportId`, `classIRI`, optional `additionalClassIRIs` and `conditionalClasses`; return checked model and preview revision without writes. |
| `POST /api/jobs/:jobId/row-subject-model/save` | Require the same definition, preview `revision`, `actor`, `rationale`, and `confirmed: true`; append a review and mark the ZIP stale. |

Omit `columnIndices` for policy `sodpub-row-subject-model-1`. Composite policy `sodpub-row-subject-model-2` requires two to four distinct, valid integer positions in `columnIndices`, starting with the required `columnIndex`. Empty/single-item arrays, `null`, duplicate positions and mismatched first components are rejected. The canonical definition includes the exact ordered array only for composite models.

The revision binds improved CSV bytes, CSVW bytes, available imported class choices, saved history, definition and supported policy versions. All five model policies remain valid; old single-column evidence is not migrated or rewritten automatically. Context revisions changed with this extension, so earlier open previews and current-download references must be refreshed. Save recomputes under the job metadata lock and rejects a stale revision with HTTP 409. Concurrent requests in one API process cannot both overwrite the same preview. Multiple API instances require external coordination.

`metadata/row-subject-model.json` uses schema `sodpub-row-subject-reviews-1` and retains up to 50 reviews: checked model, source/CSVW SHA-256, actor, rationale and timestamp. Previous reviews are preserved. Writes use atomic replacement; damaged history and invalid file/directory locations are rejected. History is bounded to 4 MiB and never silently truncated. The workbench displays the current definition and review count; the JSON artifact retains the full history.

A model becomes stale when CSV/CSVW bytes change, any selected imported class becomes unavailable or its method changes. Current calculations are recomputed on read to reject inconsistent results. Checksums and declared reviewer names support local traceability, not independent authentication or tamper-proof evidence.

[Relationship decisions](row-relations.md) now also participate in context revisions and unsaved-edit protection. Changing the row definition can make those decisions stale; they must be rechecked and confirmed or explicitly removed before another instance RDF export. Active imported literal assignments retain their existing guard against changing the row definition.

## Verification

Core fixtures cover lexical preservation, reserved characters, full-column checks, positional columns, empty datasets and bounded diagnostics. Service fixtures cover confirmation, revisions, concurrent saves, history, stale inputs, unknown classes, damaged evidence and path confinement, while asserting unchanged CSV and CSVW. The browser fixture covers real endpoints, single/additional class selection, leading-zero previews, confirmation, literal application, RDF export, reload and conflict handling.

Run core tests and `npm run test:metadata-publication` after building core/API. Targeted browser check: `npm exec -w @sodpub/frontend -- playwright test row-subject-model.spec.ts`.
