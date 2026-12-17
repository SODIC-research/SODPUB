# Require every target to be referenced

The optional **Use every target at least once** rule checks whether every row of the complete reviewed target dataset has an incoming reference from the selected relationship. It works within one dataset or between two local datasets. It does not change CSV values, create relationships or copy target resources.

## Try the workflow

1. Follow the [separate-dataset relationship workflow](target-row-relations.md) using [records-with-places.csv](../../examples/datasets/records-with-places.csv) as source and [places-target-unused.csv](../../examples/datasets/places-target-unused.csv) as target. Import [records.ttl](../../examples/ontologies/records.ttl) in both jobs; use source class Record and target class Place, with distinct prefixes and target key `area`, `place`.
2. Select reference columns `area`, `place` and property `https://example.org/sodpub/records#locatedAt`. Enable **Use every target at least once** and check. Two of three target entities are referenced. Target data row 3 (`001/03`) is unused; its row number and full IRI are displayed. Acceptance is blocked. An explicit rejection can be retained.
3. For a passing example, use [places-target.csv](../../examples/datasets/places-target.csv) as the reviewed target. Both target entities are used. The source's third row has an empty reference, which remains allowed unless **Require a reference in every row** is also selected.
4. Explicitly accept the passing relationship. Reloading restores the rule. The RDF preview/export records target counts alongside the selected mapping and its retained policy. If the target later gains an unused row, its changed snapshot invalidates the current export; a fresh check identifies the unused entity. Old export artifacts remain immutable.

## Scope and combinations

- Coverage is per exact ordered reference-column selection and target job. Different mappings are never combined, even when they use the same property. Partial coverage in two mappings cannot satisfy this rule for either mapping.
- Every target row counts, including rows without a conditional type required by the property's range. Range/domain compatibility remains a separate check on resolved pairs; the rule does not implicitly filter a target dataset.
- Complete lexical tuples determine target identity. Leading zeros and distinct composite identifiers remain distinct. Empty or unresolved references do not cover a target; unresolved references retain status precedence.
- Repeated references are allowed unless **Use each target at most once** is also selected. Combining the two rules requires exactly one source reference per target. This does not require every source row to be filled.
- In a nonempty finite same-dataset graph with at most one outgoing edge per row, covering every target implies a cycle. **Use every target at least once** and **Disallow cycles** therefore cannot pass together. The editor explains this combination; the checker still returns the actual findings. Self references count as coverage but can independently be forbidden.

These are explicit local review requirements, not OWL inference, generated SHACL constraints or global graph cardinalities.

## API and retained evidence

Set `referencePolicy.requireAllTargets: true` in the existing same-dataset or separate-target check and acceptance/rejection request. Only booleans are accepted. Disabled/absent flags preserve legacy policy versions and assessment shapes. Changing the flag requires a new assessment token, including when relaxing the rule. Removal preserves the policy of the removed decision and remains possible without an available target.

The enabled rule selects `sodpub-row-relation-check-10` or `sodpub-target-row-relation-check-8`, including models with numeric/AND class conditions and other enabled relationship rules. Assessments include:

```json
{
  "targetCoverage": {
    "totalTargets": 3,
    "referencedTargets": 2,
    "unreferencedTargets": 1,
    "findings": [{ "targetRow": 3, "targetIRI": "https://example.org/places/001/03" }]
  }
}
```

Counts cover all target rows. Findings contain at most 20 unused targets in target row order; row numbers are one-based and exclude the header. `constraintViolations.unreferencedTargets` and reason `unreferenced-targets` expose the violation. A positive coverage count alone does not establish domain/range compatibility.

RDF generator `sodpub-instance-rdf-20` independently verifies coverage before returning RDF. Successful `relationColumns` evidence includes `targetCoverage` counts for each enabled selection. API preview, generation and current download also revalidate source/target snapshots and review decisions. Historical export receipts are not rewritten; generate a fresh current export after the generator change.

## Verification (2026-10-14)

All 64 targeted core/service tests passed, including complete/incomplete coverage, distinct composite keys, bounded findings, empty/unresolved references, interactions with uniqueness and cycles, per-selection RDF enforcement, exact review tokens, retained rules and removal without a target. Adding an unused target invalidates current exports/downloads and blocks renewed acceptance while preserving the historical receipt.

Both targeted browser scenarios passed: same-dataset composite mappings explain unused targets and conflicting cycle rules; separate-target mappings retain and restore coverage through review, export and removal. Workspace typechecks, core/API builds, OpenAPI regeneration and the frontend production build passed. All four check/review API schemas expose the optional boolean flag; 185 local documentation links resolved. No live portal verification or empirical study was performed.
