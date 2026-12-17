# Explicit allowed values for literal columns

Imported properties can now carry a reviewed list of allowed cell values. This supports status/category fields and exact code lists. The list is explicitly entered by the reviewer; SODPUB does not extract an OWL enumeration, infer categories or recode cells. Each nonempty cell must match a listed string and still satisfy the property's datatype, domain and any other selected rules.

## Example workflow

1. Upload [literal-allowed-values.csv](../../examples/datasets/literal-allowed-values.csv), rejecting transformation proposals so spelling and whitespace remain available for review.
2. Import [literal-allowed-values.ttl](../../examples/ontologies/literal-allowed-values.ttl). Save a row model using `id`, class `https://example.org/sodpub/choices#Record` and an HTTP(S) subject prefix ending in `/`.
3. Load properties, select `invalidStatus` and property `ex:status`. Enable **Set allowed cell values** and add `offen`, `geschlossen` and `unbekannt` as separate entries. Check the column: all three rows fail because case, trailing whitespace and the unlisted `pending` value do not match.
4. Select `status`, configure the same list and check again. All three rows pass. Enter reviewer/rationale and explicitly confirm application.
5. Reload the job and select the assignment. The saved list returns in canonical order. Editing, adding or removing an entry clears the prior check and confirmation. Use **Restore saved value rules** to discard rule edits; removal of an assignment uses its saved rules.
6. Generate confirmed RDF. The mapped-column evidence contains the exact allowed list, and the literals preserve their reviewed spellings.

## Meaning and limits

The list contains 1–100 distinct, nonempty strings of at most 500 UTF-16 code units each. Duplicate, empty, oversized or nonstring entries are rejected. The UI provides one text field per entry, including support for line breaks. Exactly empty cells are handled by the separate required-value rule and cannot be entered as a choice; whitespace-only strings are nonempty.

Comparison is exact: no trimming, case folding, Unicode normalization, number conversion, substring matching or regular expressions. `01` and `1`, `Open` and `open`, and composed/decomposed Unicode forms remain different. Sorting canonicalizes only list order, not its entries or source cells. The order is deterministic JavaScript string order, not locale collation. Identical sets submitted in different orders have the same assessment token.

All selected rules apply together. A listed string can still violate its datatype or a numeric range; a listed value repeated in multiple rows can still violate lexical uniqueness. Configuration does not attempt to prove that combinations have a possible solution. The actual column must pass every rule. This is a local column restriction, not vocabulary membership validation, a foreign-key relationship or a graph-wide constraint.

`disallowedValues` counts all nonempty cells not in the list. Findings use `value-not-allowed`, with one-based data-row numbers excluding the header. The shared constraint list retains at most 20 findings; one row can have multiple findings under different rules. Literal-validity counts remain separate. Invalid lists block checking; disallowed cells block acceptance. Explicit rejection remains available.

## API and evidence

Both `check-property` and `review-property` accept an optional `allowedValues` array inside `valuePolicy`:

```json
{
  "required": true,
  "allowedValues": ["offen", "geschlossen", "unbekannt"]
}
```

The server sorts this list before binding it into the assessment token. Changing membership requires a fresh assessment and decision. Enabled lists select applicability method `sodpub-ontology-applicability-10` and constraint policy `sodpub-literal-constraints-3`, including when combined with numeric rules. Without a list, the previous policies and assessment shapes remain unchanged. Existing datatype policy evidence remains retained.

The list is stored in review/application/export evidence. Current publication integrity rechecks it; malformed or inconsistent retained policies are rejected. It is not emitted as a CSVW enumeration or SHACL shape. RDF generator `sodpub-instance-rdf-20` independently enforces list membership before serialization and retains the list in `mappedColumns`. Generate a fresh current export after the generator change; historic export receipts remain unchanged. No portal transfer is added.

## Verification (2026-10-15)

43 targeted core tests passed, covering list limits, canonical order, exact whitespace/case/Unicode/numeric spelling, empty cells, bounded findings, combined constraints and independent RDF checks. Eight API scenarios passed list/order binding, membership changes, malformed input, publication integrity, retained evidence and removal, alongside existing numeric, temporal and row-class workflows. The new list browser scenario and the existing numeric-range scenario passed, including duplicate/empty list blocking, editing, confirmation reset, canonical reload, saved-list restoration and export evidence. Workspace typechecks, core/API/frontend builds and OpenAPI generation passed. The included example produced three expected findings and preserved valid literals; 301 local documentation links resolved. These are local implementation checks, not empirical effectiveness or live portal verification.
