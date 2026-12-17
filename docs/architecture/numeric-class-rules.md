# Numeric ranges for conditional classes

Implemented in the working tree after source archive 1.144.2. A reviewed conditional class can use an explicit decimal range instead of an exact text comparison. The rule changes class membership only; it does not convert CSV cells, change CSVW datatypes or alter entity identifiers.

## Try it

1. Review [conditional-records-numeric.csv](../../examples/datasets/conditional-records-numeric.csv) and import [conditional-records.ttl](../../examples/ontologies/conditional-records.ttl).
2. Load **Row and entity model**, choose identifier `id`, primary class `https://example.org/sodpub/conditional#Record`, and an HTTP(S) prefix ending in `/`.
3. Add a class rule on `age`, select **Numeric range**, set lower bound `18` (inclusive) and upper bound `65` (exclusive). Select class `https://example.org/sodpub/conditional#Special`.
4. Add an AND condition on `status`, using **Exact text** and value `active`. Check the model. Rows 1 and 2 match. Row 3 reaches the excluded upper bound; row 4 fails the text condition. Rows 5 and 6 have empty/invalid numeric values and appear in the numeric findings. These values never match a numeric condition, but do not invalidate identifiers or prevent an explicitly reviewed model from being saved.
5. Enter reviewer/rationale, confirm and save. Reload to inspect the retained bounds and conditions. Conditions are sorted by column position. Changing a bound, inclusion or comparison mode clears the preview and confirmation.
6. Check and accept `specialValue` against its column (`specialvalue` after header normalization) and `related` against `relatedId` (`relatedid`). The two populated literal values and resolved links belong to Special rows. Export RDF: eight type statements, two literal statements and two relationship statements. The two-row cycle requires leaving **Disallow cycles** disabled.

## Decimal policy

Set at least one bound. Both ends default to inclusive and can explicitly exclude their endpoint. Equal bounds are allowed only if both are inclusive. Reversed or empty intervals, inclusivity flags without the corresponding bound, unknown fields and nonstring bounds are rejected.

Use a decimal point and optional sign: `18`, `+018.00`, `-.5`, `1.` are accepted. Whitespace, decimal commas, grouping separators, exponent notation, hexadecimal numbers, NaN and infinity are rejected. Each bound/cell is limited to 500 characters for this comparison. Cells that cannot be read under this policy never match; no locale or missing-value meaning is guessed. This is an explicit application policy, independent of the column's CSVW datatype.

Comparison uses exact decimal digits, without JavaScript floating-point conversion. Leading zeros and equivalent decimal spellings compare numerically equal. Bounds are canonicalized (`+018.00` becomes `18`, negative zero becomes `0`); source cells and subject IRIs retain their lexical form. Choose **Exact text** for codes whose spelling matters.

## API and evidence

Each condition contains exactly one of `equals` or `numericRange`. Numeric and text conditions can be combined within the existing AND rules, up to four distinct columns per rule, eight rules and four declared classes in total. Different rules remain alternatives. For example:

```json
{
  "columnIndex": 1,
  "numericRange": { "min": "18", "max": "65", "maxInclusive": false },
  "classIRI": "https://example.org/sodpub/conditional#Special",
  "and": [{ "columnIndex": 2, "equals": "active" }]
}
```

The model and export previews retain each rule's `matchedRows`. Numeric rules additionally retain `numericInvalidRows` (distinct rows with at least one invalid numeric condition) and at most 20 `numericFindings` with one-based data `row`, zero-based `columnIndex` and a value truncated to 200 characters. Every numeric condition is inspected across all rows, even if another AND condition already fails. Out-of-range valid numbers are not numeric errors. Multiple matching rules still emit each type only once.

Numeric rules select model policy `sodpub-row-subject-model-6`, literal applicability `sodpub-ontology-applicability-5`, same-dataset relationship policy `sodpub-row-relation-check-9` and cross-dataset policy `sodpub-target-row-relation-check-7`. The relationship policies include enabled reference constraints. Text-only models retain their previous policies and report shapes.

RDF generator `sodpub-instance-rdf-20` retains the numeric rules and findings and emits actual per-row types. Canonical definitions bind preview/save tokens, application evidence and source/target snapshots. Rule changes require a new review; active literal assignments must be removed before a model change, and relationship decisions/current exports become stale. Old export receipts remain immutable. No ontology inference, target-graph copying or portal transfer is added.

## Verification (2026-10-13)

All 64 targeted core/service tests passed across numeric and text conditions, relationship constraints, retained model decisions and RDF generation. Cases include exact large/fractional values, signed zero, excluded endpoints, malformed ranges, invalid cells, canonical mixed AND rules, revision conflicts and per-row source/target applicability. All four row-model browser scenarios passed (single, multiple, text-conditional and numeric-conditional classes), including property application, RDF download, reload and concurrent-review protection.

Workspace typechecks, core/API builds, OpenAPI regeneration and the frontend production build passed. The generated API schemas were checked for exclusive text/range selection, numeric AND conditions and strict decimal syntax; 181 local documentation links resolved. This is implementation verification, not an empirical study or a live portal acceptance test.
