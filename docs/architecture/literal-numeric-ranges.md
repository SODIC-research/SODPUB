# Explicit numeric ranges for literal columns

The imported-property workflow supports a reviewed numeric range in addition to required values and lexical uniqueness. A steward can define a minimum, maximum or both, with each endpoint inclusive or exclusive. Comparisons use exact decimal digits, so values slightly beyond a bound cannot pass due to floating-point rounding. CSV cells, signs and precision remain unchanged.

## Example workflow

1. Upload [literal-numeric-ranges.csv](../../examples/datasets/literal-numeric-ranges.csv), rejecting transformation proposals to preserve its lexical forms.
2. Import [literal-numeric-ranges.ttl](../../examples/ontologies/literal-numeric-ranges.ttl). Save a row model using `id`, class `https://example.org/sodpub/ranges#Record` and an HTTP(S) subject prefix ending in `/`.
3. Load properties, select `invalidShare` and property `ex:share`. Enable **Set a numeric range for nonempty values**, enter `0` and `100` and keep both endpoints inclusive. Check the property: the first two values are outside the range, while `1e2` is outside the supported decimal syntax. Acceptance is blocked.
4. Select `share`, configure the same range and check again. All values pass. Excluding the upper endpoint rejects `100`; restore the inclusive endpoint and check again. Enter reviewer/rationale and confirm application.
5. Reload and select the saved assignment: the canonical bounds and endpoint selections are restored. Generate confirmed RDF. The export retains the chosen range in its mapped-column evidence and preserves `+050.0000` exactly.

## Policy and limits

- At least one bound is required. Bounds and checked values use decimal notation with an optional sign and at most 500 characters; no whitespace, commas, grouping separators, exponents, infinity or NaN.
- Equal bounds are allowed only when both endpoints are inclusive. Reversed and empty intervals are rejected before assessment. An omitted bound is unbounded; its inclusion flag must also be omitted.
- Bounds are canonicalized for review evidence, for example `+000.0` becomes `0`. Canonicalization never rewrites source cells. Inclusive endpoints are the default; only explicit exclusions remain as flags.
- Exactly empty cells are handled by the separate required-value rule. Nonempty cells must satisfy both the declared datatype and the explicit range. Numeric-looking string properties can also receive a range; this does not change their datatype to a number. An integer property still rejects fractional values even when they fall inside the selected range.
- Lexical uniqueness remains independent: `01` and `1` are distinct strings even though numeric comparison treats them equally. Ranges constrain individual cells, not cross-column relationships, aggregates or units. No OWL facets are inferred.

Every data row is checked. `invalidNumericValues` counts nonempty cells outside the supported decimal syntax or length; `outsideNumericRange` counts supported decimals beyond the selected interval. Both block acceptance. They remain separate from existing datatype validity counts. Findings identify the row and distinguish `numeric-value-unassessed` from `numeric-value-outside-range`; the shared constraint list retains at most 20 findings in source-row order. A duplicate outside the interval can produce two findings for one row.

## API and evidence

`check-property` and `review-property` accept the existing `valuePolicy` with an optional range:

```json
{
  "required": true,
  "numericRange": {
    "min": "0",
    "max": "100",
    "minInclusive": false
  }
}
```

This requires `0 < value <= 100`. Endpoint flags require their matching bound. Unknown range keys and invalid field types are rejected. Enabled numeric ranges use `sodpub-ontology-applicability-9` and `sodpub-literal-constraints-2`; required/unique-only reviews retain method 8 and constraint policy 1. Existing datatype policy evidence remains present.

Canonical bounds and endpoint flags are bound into the assessment token. Editing a range clears the UI result and confirmation; the API rejects decisions made against a different range. Changing saved rules requires a new assessment and decision. Removal uses the saved rules, with **Restore saved value rules** available in the UI. Publication integrity rechecks the active rules. They are retained in SODPUB review/application evidence, not emitted as CSVW constraints or SHACL shapes.

RDF generator `sodpub-instance-rdf-20` independently validates the range before serialization and includes it in `mappedColumns`. Generate a new current export after this version change; old receipts remain unchanged. No portal operation is added.

## Verification (2026-10-15)

40 targeted core tests passed, including exact boundaries/fractions, malformed intervals, combined rules, empty values, datatype gates, bounded findings and independent RDF enforcement. Six API scenarios passed policy binding, changed-bound rejection, retained evidence, removal and existing temporal/single/multiple/conditional-class paths. Two browser scenarios passed range entry, invalid intervals, endpoint exclusion, confirmation reset, canonical bounds after reload, saved-rule restoration and export evidence, alongside the existing required/unique workflow. Core/API builds, OpenAPI generation and the frontend production build passed. The included example produced the expected range findings and preserved RDF lexical values; 292 local documentation links resolved. These checks are local implementation verification, not empirical effectiveness or live portal verification.
