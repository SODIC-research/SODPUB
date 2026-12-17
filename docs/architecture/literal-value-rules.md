# Required and unique literal values

Imported literal assignments now support two optional, explicitly reviewed rules: require a value in every data row and require unique nonempty cell strings. They apply to one positional column across the entire current dataset. Neither rule is inferred from an ontology. Existing checks without these rules retain their previous assessment policy and behavior.

## Example workflow

1. Upload [literal-value-rules.csv](../../examples/datasets/literal-value-rules.csv), preserving its cell values during CSV review.
2. Import [literal-value-rules.ttl](../../examples/ontologies/literal-value-rules.ttl). Save a row model using identifier `id`, class `https://example.org/sodpub/values#Record` and an HTTP(S) subject prefix ending in `/`.
3. Load imported properties, choose `incompleteCode` and property `ex:code`, then enable both rules. The check reports one missing required value at data row 3 and one duplicate at row 2, referencing the first occurrence at row 1. Acceptance is blocked; explicit rejection remains possible.
4. Select `code`, enable both rules and check again. `001`, `1` and `002` are distinct strings, so the column passes. Enter reviewer/rationale and explicitly confirm application.
5. Reload the job and select the same assignment: both saved rules are restored. Changing a rule clears the assessment and confirmation. To remove the assignment, restore its saved rules, check again and explicitly choose removal.
6. Generate a confirmed local RDF export. The export rechecks both rules, retains them in `mappedColumns` and emits unchanged literal spellings. Publication metadata needs renewed approval after applying, changing or removing an assignment.

## Meaning and limits

| Rule | Behavior |
|---|---|
| `required` | Only exactly empty strings are missing. Every data row is checked, including rows without a conditional domain class. Other literal/domain checks still apply. |
| `uniqueValues` | Compare exact nonempty strings in this column. No trimming, case folding, Unicode normalization or datatype value-equivalence comparison. Repeated empty cells do not participate. |
| Both disabled | Omit `valuePolicy` and preserve legacy behavior. An entirely empty column still cannot pass the existing applicability check. |

For string properties, a whitespace-only cell counts as a present value. Numeric/temporal lexical rules can independently reject it. `NA` and `null` remain ordinary values. `01` and `1` remain distinct even if a numeric datatype gives them the same mathematical value. This is lexical column uniqueness, not an RDF key, OWL inverse functionality, cross-column uniqueness or graph-wide cardinality. Other columns mapped to the same property are not combined. The system does not fill missing values, merge rows or alter identifiers.

Counts cover all rows. `missingRequired` counts missing cells; `duplicateRows` counts occurrences after the first; `duplicatedValues` counts distinct repeated strings. At most 20 findings are retained in source-row order, with one-based data-row numbers excluding the header. Duplicate findings include `firstRow`. Literal validity counts remain separate, so valid strings may still violate a selected value rule.

## API, evidence and export

Both `check-property` and `review-property` accept optional `valuePolicy: { required: true, uniqueValues: true }`. Unknown fields and nonboolean flags are rejected. False flags are omitted during canonicalization. Enabled rules select applicability method `sodpub-ontology-applicability-8` and constraint policy `sodpub-literal-constraints-1`; integer/temporal checks also retain their lexical policy evidence. Other assessments keep their existing method versions.

The assessment token binds the canonical rules along with property, column and current data/model/review context. A decision using changed rules must be checked again. Rejection and acceptance retain the policy in both the review and its assessment. Removal must use the currently active rules, preserving what was removed. The UI offers **Restore saved value rules** and includes edited rules in its unsaved-change protection.

CSVW still receives the reviewed property and datatype. These extra rules are stored in SODPUB review/application/export evidence, not written as CSVW constraints or SHACL shapes. Current publication integrity rechecks them. Inconsistent policy evidence is rejected. RDF generator `sodpub-instance-rdf-20` enforces the rules independently before serialization and retains them in export receipts. Generate a fresh current export after the generator change; old receipts remain immutable. Removing or changing a reviewed assignment invalidates current RDF access as before. No portal transfer is added.

## Numeric interval extension

An optional `numericRange` now adds [explicit minimum/maximum bounds](literal-numeric-ranges.md). Numeric ranges use applicability method 9 and constraint policy 2; required/unique-only rules keep method 8 and policy 1. All selected rules must pass together.

## Allowed-value extension

An optional `allowedValues` list adds [exact permitted cell values](literal-allowed-values.md). Lists select applicability method 10 and constraint policy 3, including combinations with numeric bounds; earlier policies remain unchanged when lists are omitted.

## Verification (2026-10-14)

37 targeted core checks and five real API scenarios passed, covering full-row constraint counts, exact lexical comparisons, missing values, bounded findings, legacy behavior, domain/datatype gates, malformed policies, changed-rule tokens, retained decisions, publication integrity, damaged policy evidence and removal. Two browser scenarios passed new-rule findings, blocked acceptance, confirmation reset, reload/restoration, RDF evidence and the existing restricted-integer workflow. Workspace typechecks, core/API builds and OpenAPI regeneration passed. These are local technical checks, not empirical effectiveness or live portal verification.
