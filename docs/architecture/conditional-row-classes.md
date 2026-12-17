# Conditional row classes

[Grouped/negated expression rules](primary-row-class-expressions.md) now extend the simple rules described below with bounded AND/OR/NOT, nonempty criteria, detailed node counts and portable JSON drafts. The expression extension awaits functional/regression testing; the earlier verification records below apply to the simple rules only.

Implemented in the working tree after archive 1.144.2. A reviewed row model can add a class only to rows whose cell exactly equals a chosen string or satisfies an [explicit numeric range](numeric-class-rules.md). The primary class and any uniform additional classes still apply to every row. Subject IRIs, CSV values and row order remain unchanged.

## Try it

1. Review [conditional-records.csv](../../examples/datasets/conditional-records.csv) and import [conditional-records.ttl](../../examples/ontologies/conditional-records.ttl).
2. Load **Row and entity model**, select identifier `id`, primary class `https://example.org/sodpub/conditional#Record` and an HTTP(S) prefix ending in `/`.
3. Under **Conditional additional classes**, add a rule: column `kind`, exact comparison value `special`, class `https://example.org/sodpub/conditional#Special`.
4. Check the model. The rule matches two rows. The first two entities have Record and Special; the third has only Record. Review the actual types alongside the subject IRI examples, then enter reviewer/rationale and confirm.
5. Check and accept `specialValue` for the corresponding CSV column (`specialvalue` after accepted header normalization). Its domain is Special, and all nonempty values occur on Special rows. The empty value on the third row produces no literal assertion. Applying the property updates CSVW and requires renewed publication approval as usual.
6. Check `related` against `relatedId` (`relatedid` after header normalization). Both resolved source/target pairs are Special; the third row has no reference. Accept after reviewing the scope. Requiring references in every row would reject the third row; disallowing self references or requiring unique targets permits the two-row cycle.
7. Generate the local RDF export: five type statements, two literal statements and two links, nine distinct statements in total. The third row has no Special type. Conditional rules and their match counts are retained in export evidence.

## Exact and bounded rules

`conditionalClasses` is an optional array of one to eight `{ columnIndex, equals, classIRI, and? }` objects. Column indexes are zero-based positions. `equals` is a string of at most 500 characters. Comparison preserves case, whitespace and leading zeros; `01`, `1` and ` 01` differ. An empty string explicitly matches empty cells. Alternatively, replace `equals` with `numericRange` for an [exact decimal interval](numeric-class-rules.md), including inclusive/exclusive endpoints and invalid-cell findings. There are no regular expressions, trimming, defaults or remote lookups.

### Combining columns with AND

Use **Add AND condition** within a rule to require additional text or numeric matches. All conditions in one rule must match; separate rules remain alternatives and combine their matching classes. One rule can use two to four distinct columns. The API represents extra conditions as `and: [{ columnIndex, equals }]` with one to three entries. Omit `and` for a single condition; null/empty arrays, repeated columns, unknown fields, invalid indexes and overlong/nonstring values are rejected. Conditions are sorted by column position, including the initial condition, so changing their order produces the same reviewed definition. The editor restores this canonical order on reload. Removing the last additional condition returns to the existing single-condition format and policy.

For example, upload [conditional-records-and.csv](../../examples/datasets/conditional-records-and.csv) with the same ontology and model workflow above. Select `kind = special` AND `status = active` for class Special. Only rows 1 and 2 match; row 3 is special but inactive, and row 4 is active but ordinary. After accepting `specialValue` and `relatedId`, the local export contains six type statements, two literal statements and two links. Both conditions and the combined match count are shown in model/export previews and retained evidence.

```json
{
  "columnIndex": 1,
  "equals": "special",
  "classIRI": "https://example.org/sodpub/conditional#Special",
  "and": [{ "columnIndex": 2, "equals": "active" }]
}
```

At most four distinct classes may be selected across primary, uniform additional and conditional classes, all declared in the same retained ontology. A conditional class cannot already be uniform. Duplicate rules, missing/unknown fields, noninteger/out-of-range columns, nonstring comparisons, empty rule arrays and excess rules/classes are rejected. Omit the field when unused. Rules are canonically sorted because order does not matter. Multiple matching rules combine classes without duplicate type statements; this supports alternative exact values for one class. Zero-match rules remain valid and display zero explicitly; they generate no type statements.

The primary class is never removed. These rules do not infer subclasses, prove class consistency, construct nested resources or perform general ontology alignment. Reviewers remain responsible for the meaning of the classification. All rows are evaluated; the model displays up to five subject/type examples and a full-row match count per rule.

## Applicability and retained evidence

Literal domains must be present in the actual class set of **every row with a nonempty mapped value**. Empty cells generate no literal statement and do not require that property's domain class. Missing domains, blank-node/complex declarations and unsupported ranges remain unproven. Reports include `domainMismatchRows` and at most 20 `domainFindings` with row positions and missing named classes.

For relationships, each resolved pair is checked against the source row's actual classes and the matched target row's actual classes. This also applies to separate datasets, composite identifiers and multiple domain/range declarations. Reports include full-row `typeMismatchCounts` for source/target and at most 20 `typeFindings`. Empty references generate no edge; unresolved references still prevent acceptance. Ordinary option displays list the uniform classes, while conditional assessment findings explain per-row differences.

Rules, exact strings, match counts and bounded examples bind model preview/save revisions and retained model history. Changing a rule clears the frontend preview and requires fresh confirmation; reloading restores saved rules. All classes, including zero-match ones, must remain available in the retained import. Active imported literal assignments must be removed before a model-definition change. Relationship decisions become stale after rule changes and require renewed review or explicit removal. Separate target snapshots retain the complete conditional model, so target changes block current exports/downloads.

Text-only single-condition policies remain row model `sodpub-row-subject-model-4`, literal applicability `sodpub-ontology-applicability-3`, same-dataset relationships `sodpub-row-relation-check-6` and target relationships `sodpub-target-row-relation-check-5`. A text-only AND rule selects row model 5, literal applicability 4, same-dataset relationship 7 and target relationship 6. Numeric rules select model 6, literal applicability 5, same-dataset relationship 9 and target relationship 7. Text-only models retain their former assessment shapes and policies. RDF generator `sodpub-instance-rdf-20` emits each row's actual types, counts actual type assertions toward the 100,000-statement bound and retains complete rules and `conditionalClassMatches` in preview/export evidence. Old RDF receipts are retained unchanged; generate a new current export after the generator change.

Saving a model does not change CSV/CSVW or publish portal metadata. Explicit literal application and relationship decisions continue through their existing workflows; no target graphs are copied.

## Verification

On 2026-10-12, 70 distinct targeted Core/service/API checks passed across the modeling suites, including exact matching, malformed/over-limit rules, canonical order, overlapping rule deduplication, zero matches, row-specific literal and relationship domains/ranges, composite identifiers, target-rule changes, retained evidence and publication approval invalidation. Five real-endpoint browser scenarios passed for single, uniform-multiple and conditional classes, composite relationships and separate targets. All workspace type checks, Core/API builds, OpenAPI regeneration and the frontend production build passed. These are implementation checks; no empirical study or live portal acceptance is claimed.

On **2026-10-13**, the AND extension passed 72 targeted Core/service/API tests and four real-endpoint browser scenarios (single, uniform-multiple and conditional row models, plus separate target relationships). Checks cover canonical condition order, duplicate/repeated-column rejection, partial-match exclusion, per-row type applicability, exact-condition revision conflicts, saved-rule restoration and RDF evidence. Core/API builds, workspace type checks (including the corrected frontend reload conversion), OpenAPI regeneration and the frontend production build passed.

After building Core/API, run:

```powershell
node --test packages/core/dist/conditionalClasses.test.js packages/core/dist/rowSubjectModel.test.js packages/core/dist/rowRelations.test.js packages/core/dist/instanceRdf.test.js packages/core/dist/multiClassModel.test.js packages/core/dist/ontologyApplicability.test.js scripts/testRowSubjectModels.mjs scripts/testTargetRowRelations.mjs scripts/testImportedPropertyReviews.mjs
npm exec -w @sodpub/frontend -- playwright test tests/row-subject-model.spec.ts tests/composite-row-model.spec.ts tests/target-row-relations.spec.ts
```
