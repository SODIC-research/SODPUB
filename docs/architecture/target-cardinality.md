# Reviewed counts of references per target

Same-dataset and separate-target relationships support an explicit inclusive minimum/maximum number of references per target row. This extends the existing unique-target and complete-coverage rules to intervals such as two to five source rows per category. The rule is reviewed for one exact relationship selection and independently enforced during RDF generation.

## Example workflow

1. Upload [cardinality-places.csv](../../examples/datasets/cardinality-places.csv) and [cardinality-records.csv](../../examples/datasets/cardinality-records.csv), preserving their identifiers during CSV review.
2. Import [target-cardinality.ttl](../../examples/ontologies/target-cardinality.ttl) into both jobs. Save target model class `https://example.org/sodpub/cardinality#Place` with identifier `id` and a prefix such as `https://example.org/places/`. Save source class `https://example.org/sodpub/cardinality#Record`, identifier `id` and prefix `https://example.org/records/`.
3. In the source job, load the separate-target workflow, select the places job, map `placeId` to its identifier and select `ex:locatedAt`.
4. Enable **Limit the number of references per target**. Set minimum and maximum to `2`. All three places have exactly two resolved source references. Counts show three targets within bounds.
5. Set maximum to `1` and minimum to `0`: all three targets exceed the maximum. Set minimum to `3` and maximum to `3`: all three fall below the minimum. Invalid/reversed bounds block the check; violated counts block acceptance.
6. Restore the intended `2`–`2` interval, recheck, enter reviewer/rationale and explicitly accept. Reloading the same selection restores the saved bounds. Generate a confirmed local RDF export: its relationship evidence includes the policy and successful target counts. Only source resources and links are emitted.

The same controls work for same-dataset references using the current row model as the target. Every row of that dataset is then a target, including rows that are not referenced.

## Meaning and limits

- Bounds are whole numbers from 0 to 100000, with at least one supplied. Both endpoints are inclusive. Minimum must not exceed maximum. An omitted minimum means zero; an omitted maximum is unbounded. Minimum zero is omitted canonically, and minimum zero alone disables the additional rule. Maximum zero remains an explicit prohibition on references.
- Count each source row whose complete selected reference resolves to a target. Empty, incomplete or unresolved references do not increment a target count. Existing unresolved-reference and datatype/domain/range gates still apply.
- Include every target row, including those with zero references and those outside conditional classes. Class rules do not filter the counting scope. Exact single/composite identifiers preserve leading zeros and component order.
- Each relationship selection is checked separately. Other columns, properties, source datasets or separate mappings do not contribute to its counts. This is not graph-wide cardinality, an aggregate across mappings, an inferred OWL restriction or a minimum number of targets per source row.
- All selected rules apply together. `uniqueTargets` still requires at most one reference even if an explicit maximum is larger; complete coverage still requires at least one. Required source references and no-self-reference rules remain independent. A positive target minimum together with same-dataset acyclicity cannot pass for a finite nonempty dataset; the UI explains this combination.

`targetCardinality` reports `totalTargets`, `withinBounds`, `belowMinimum` and `aboveMaximum`. All targets contribute to counts. At most 20 findings are retained in target-row order, with one-based target data-row numbers, exact target IRIs, actual reference counts and `below-minimum`/`above-maximum` reasons. Unresolved source references keep status precedence over cardinality violations. With no references, the existing applicability gate still blocks acceptance even if a maximum-only rule is satisfied.

## API and retained evidence

The existing same-dataset and separate-target check/review endpoints accept:

```json
{
  "referencePolicy": {
    "targetCardinality": { "min": 2, "max": 5 }
  }
}
```

Unknown fields, fractional/negative/oversized bounds, missing bounds and reversed intervals are rejected. Canonical rules bind the preview token and retained decision. Changing a bound requires a fresh check; removal retains the old policy even if a separate target has become unavailable.

Enabled intervals use same-dataset assessment `sodpub-row-relation-check-11` or separate-target assessment `sodpub-target-row-relation-check-9`. Omitted/disabled intervals retain earlier assessment shapes and policies. Option revisions include the new method support, preventing pre-upgrade previews from authorizing it.

RDF generator `sodpub-instance-rdf-20` independently counts references and enforces each selection's bounds before serialization. Export receipts include the successful count report and canonical policy. Source/target changes require renewed review and invalidate current exports/downloads; historic receipts stay retained. Generate a new current export after this generator change. No target graph copying, CSV rewriting or portal transfer is added.

## Verification (2026-10-15)

33 targeted core tests and ten filesystem-backed service scenarios passed, including malformed/canonical bounds, inclusive endpoints, zero-reference targets, composite/conditional targets, bounded findings, independent RDF enforcement and existing relationship rules. Service checks covered bound-change token rejection, restoration, damaged history, removal without target availability, target growth and immutable prior receipts. Both real API/browser workflows passed blocked invalid bounds, below-minimum findings, saved-bound restoration, export evidence and removal. Workspace typechecks, core/API/frontend builds and OpenAPI generation passed. The included example produced the expected counts and RDF; 314 local documentation links resolved. These are local implementation checks, not empirical effectiveness or live portal verification.
