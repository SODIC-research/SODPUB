# Lexical rules and reusable mapping drafts

Implementation added to the local working tree on 2026-10-15. **Functional and regression tests are deferred at the maintainer's request.** Compilation does not establish that the workflows pass; see the [implementation note and pending checks](../research/literal-lexical-implementation-2026-10-15.md).

Imported literal assignments now accept explicit character sets, exact prefixes/suffixes and a rule against outer whitespace. The rules supplement length, required values, uniqueness, allowed lists, numeric intervals and datatype checks. All selected rules must pass; values are never rewritten.

## Character rules

| Rule | Meaning for each nonempty lexical value |
| --- | --- |
| ASCII digits | Every character must be `0` through `9`. Signs, separators, spaces, line breaks, full-width digits and other Unicode digits fail. Leading zeros remain unchanged. |
| ASCII letters | Every character must be `A` through `Z` or `a` through `z`. Accented letters, spaces, digits and punctuation fail. |
| ASCII alphanumeric | Every character must be an ASCII letter or digit. Hyphens and underscores fail. |
| Prefix / suffix | Literal, case-sensitive `startsWith` / `endsWith` checks. No regular-expression interpretation, Unicode normalization or case conversion. Each affix must be nonempty valid Unicode text of at most 500 UTF-16 units. |
| No outer whitespace | `value.trim() === value`, using ECMAScript whitespace/line terminators. Detects rather than removes surrounding whitespace. Internal whitespace is unaffected unless a character set rejects it. |

Select **Set lexical character rules** and choose at least one criterion. An enabled empty rule group is invalid. Clearing a prefix/suffix field disables that criterion. Character sets cover the entire cell, including any prefix or suffix: requiring digits together with prefix `DE-` cannot pass. The preview explains the resulting violations instead of changing the selected rules.

Exactly empty cells use the required-value rule and are excluded from lexical checks. Space-only cells are nonempty. Independent counts report disallowed characters, missing prefixes, missing suffixes and outer whitespace; one value can violate several rules. Shared findings retain up to 20 row/reason entries across all selected value rules.

## Built-in draft templates

Expand **Value rule templates** to choose:

- **Five ASCII digits:** length exactly five plus ASCII digits; empty cells remain allowed unless required is enabled separately. This does not establish a valid postcode or geographic assignment.
- **Required identifier:** required, lexically unique, ASCII alphanumeric, without outer whitespace. This does not establish an externally registered identifier.
- **Text without outer whitespace:** retain all text except that surrounding ECMAScript whitespace causes a failed check.

A template replaces the entire current value-rule draft. It neither selects a datatype nor changes data or retained assignments. Inspect and adjust the draft, run a fresh applicability check and explicitly confirm. The existing saved-rule restore action remains available.

## Portable custom rule templates

Under **Reuse custom value rules as JSON**, download the current canonical rule draft or load a SODPUB JSON rule file. The file contains only:

```json
{
  "schemaVersion": "sodpub-literal-rule-template-1",
  "valuePolicy": {
    "lengthRange": { "min": 5, "max": 5 },
    "lexicalRules": { "characterSet": "ascii-digits" }
  }
}
```

Import replaces all draft value rules and clears the current assessment/confirmation. It transfers no columns, properties, datatype, source data, reviewer, rationale, decisions or approvals. A `valuePolicy` of `{}` clears the draft rules. Unknown fields/schema versions, malformed policies and files larger than 1 MiB are rejected. The text parser additionally bounds text length to 1,048,576 UTF-16 units. Loading blocks concurrent property checks/saves; changing context or unmounting the panel discards a pending result. Nothing is persisted until a fresh review decision is explicitly saved.

## Example workflow

1. Upload [literal-lexical.csv](../../examples/datasets/literal-lexical.csv), preserving original spelling, zeros and whitespace during CSV review.
2. Import [literal-lexical.ttl](../../examples/ontologies/literal-lexical.ttl). Save a row model using `id`, class `https://example.org/sodpub/lexical#Record` and prefix `https://example.org/records/`.
3. Check `bad_postcode` against `ex:postcode` using the five-digit template. Inspect disallowed letters/space and the too-short value. Acceptance should be blocked. Check `postcode` with the same draft; save only after reviewing the assessment.
4. Load [prefixed-identifier.json](../../examples/mapping-rules/prefixed-identifier.json) for `identifier` and `ex:identifier`. It requires `DE-` and `-X`, required/unique values and no outer whitespace. It deliberately adds no ASCII character filter, so hyphens remain possible. Inspect `bad_identifier` separately to see case, suffix and surrounding-whitespace failures.
5. Reload the saved mapping, inspect restored criteria, then inspect the read-only rule summary in [property history](imported-property-review.md) and the [RDF preview](instance-rdf-export.md). Generation independently rechecks the selected lexical rules.

The portable [five-digit file](../../examples/mapping-rules/five-ascii-digits.json) applies the same draft as the built-in template. These examples describe intended behavior; execution remains pending.

## API and evidence

Property check/review requests accept `valuePolicy.lexicalRules` with optional `characterSet`, `prefix`, `suffix`, `noOuterWhitespace`. Unknown keys/sets and invalid affixes/flags fail validation. At least one rule must be enabled. Canonical field order is character set, prefix, suffix, outer-whitespace flag; false flags are omitted. Changed criteria change the assessment token and require a new check/confirmation.

Lexical-selected assessments use `sodpub-ontology-applicability-12` with `sodpub-literal-constraints-5`. They add `invalidCharacterValues`, `missingPrefixValues`, `missingSuffixValues`, `outerWhitespaceValues` and findings with reasons `invalid-characters`, `missing-prefix`, `missing-suffix`, `outer-whitespace`. Earlier policies keep their previous method versions when lexical rules are omitted. Accepted mappings, application integrity, removal history and RDF mapped-column summaries use the shared canonical policy.

Current property-options revisions include the lexical policy version; reload before checking. The lexical extension introduced RDF generator `sodpub-instance-rdf-24`; current generator `sodpub-instance-rdf-36` also composes [named child models](nested-resources.md). Generator changes require fresh current exports while preserving older receipts. Rules are explicit local constraints, not inferred OWL restrictions or emitted CSVW facets. Portable templates are draft interchange, not evidence of a reviewed decision.
