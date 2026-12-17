# Reviewed restricted integer literals

Imported properties can use twelve XSD integer subtypes. SODPUB checks each nonempty cell against the selected built-in range, explains failures, applies explicitly accepted properties to CSVW and exports the unchanged lexical values as typed RDF literals. Bounds use exact integer comparisons rather than JavaScript floating-point numbers.

## Example

1. Upload [integer-records.csv](../../examples/datasets/integer-records.csv). Reject CSV transformation proposals to preserve the example's original lexical forms.
2. Import [integer-records.ttl](../../examples/ontologies/integer-records.ttl). Save a row model using `id`, class `https://example.org/sodpub/integers#Record` and an HTTP(S) subject prefix ending in `/`.
3. Load imported properties. Check `total`, `rank` and `delta` against their corresponding properties. The workbench shows inclusive numeric bounds and explains format, bound and length findings.
4. Review each assignment, supply reviewer/rationale and confirm application. CSVW receives `unsignedLong`, `positiveInteger` or `long`; CSV values remain unchanged. Publication approval must be renewed.
5. Generate a confirmed local RDF export. The maximum unsigned 64-bit value, `+001`, `-000` and all leading zeros remain exactly as reviewed. Identifier `001` remains part of the subject IRI. Identifiers without numeric meaning should still use `xsd:string`.

## Bounded policy

The built-in value bounds follow [W3C XSD integer datatypes](https://www.w3.org/TR/xmlschema11-2/#integer). In contrast to XSD whitespace collapsing, this local policy deliberately checks unchanged cells and rejects whitespace.

| Datatype | Inclusive minimum | Inclusive maximum |
|---|---:|---:|
| nonPositiveInteger | unbounded | 0 |
| negativeInteger | unbounded | -1 |
| long | -9223372036854775808 | 9223372036854775807 |
| int | -2147483648 | 2147483647 |
| short | -32768 | 32767 |
| byte | -128 | 127 |
| nonNegativeInteger | 0 | unbounded |
| positiveInteger | 1 | unbounded |
| unsignedLong | 0 | 18446744073709551615 |
| unsignedInt | 0 | 4294967295 |
| unsignedShort | 0 | 65535 |
| unsignedByte | 0 | 255 |

Optional signs and leading zeros are accepted; negative zero denotes zero and is allowed where zero is allowed. Fractions, exponents, grouping characters, Unicode digits and whitespace are invalid. The local input limit is 500 characters including sign; longer values are unassessed even for mathematically unbounded types. Exactly empty cells are counted separately and omitted from RDF. An entirely empty column cannot pass applicability checks. Every row is checked; findings are capped at 20 and displayed values at 200 characters.

This implements built-in integer bounds, not arbitrary OWL datatype restrictions, datatype inference, nested resources or user-defined numeric facets. Existing `xsd:integer`, decimal, temporal and other range policies remain unchanged. Domain checks still use each row's explicitly reviewed classes.

## Evidence and revisions

New range assessments use `sodpub-ontology-applicability-7`, `literalPolicyVersion: sodpub-integer-literal-1` and `integerBounds`. Bounds are strings, so JSON serialization cannot round them. Findings distinguish `integer-format`, `integer-bounds` and `integer-length`. Both invalid and unassessed values block acceptance; explicit rejection remains possible.

Property options bind the new policy into their revision, preventing pre-upgrade checks from authorizing new assignments. The application-level version still describes the existing row-class policy; the retained per-property assessment records the integer policy. RDF generator `sodpub-instance-rdf-20` independently checks values. Its version change requires a fresh current export, while old receipts remain retained. Removal preserves the CSVW datatype and invalidates current RDF access until regeneration. No portal transfer is added.

## Verification (2026-10-14)

36 targeted core tests passed, covering integer endpoints and adjacent overflows, signed zero, preserved lexical forms, unsupported formats/lengths, full-row counts, capped findings, conditional domains and independent RDF enforcement, alongside existing ontology, temporal and RDF cases. One real API/browser scenario passed invalid-acceptance rejection, explained bounds, two reviewed assignments, unchanged CSV, exact CSVW/RDF datatypes and literals, publication integrity, reload and removal invalidation. Workspace typechecks and core/API/frontend builds passed. These are technical fixtures, not an empirical evaluation or a full XSD conformance suite.
