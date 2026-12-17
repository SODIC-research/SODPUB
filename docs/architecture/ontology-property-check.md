# Imported property applicability checks

Unreleased extension: an explicitly [hierarchy-enabled selected import](ontology-hierarchies.md) adds named subclass proofs and effective parent-property constraints. Assessments identify the reasoning policy and distinguish `hierarchy-match` from direct membership. The direct-only details and original test coverage below describe the legacy/default mode; the new increment's tests are deferred.

Implemented after source archive 1.144.2. The workbench now checks a selected property from the saved row model's ontology against one CSV column. This is a read-only assessment, not an assignment, approval, OWL reasoner or full XSD validator.

## Workflow

Complete [ontology import](ontology-import.md) and save a current [row subject model](row-subject-model.md). Under that model, open **Check imported property against a column**, load properties, select a positional column and a property, then request the check. The view displays the saved row classes, explicit domain/range, counts and up to 20 findings with data-row numbers (excluding the header). Values in findings are truncated to 200 characters; every full value is checked.

Changing the selection clears the previous result. Editing or reloading the row model clears the property context and cancels pending requests. Unsaved row-model edits block this check. Results describe the requested revision; external changes require another check. No source, CSVW, review history, package state or publication approval is written by these endpoints.

## Versioned scope

Policies: `sodpub-ontology-applicability-1` for single-class models; `sodpub-ontology-applicability-2` for explicitly reviewed multiple classes. Legacy single-class report shapes remain unchanged.

- **Domain:** at least one domain must exist, and every domain must be a named node proven by the reviewed class set under the selected import mode. The default mode requires direct membership. Optional [named-RDFS mode](ontology-hierarchies.md) adds bounded subclass proofs and parent-property requirements. OWL restrictions and external imports are not evaluated. Missing proof or complex domains remain *unproven*. This is a conservative workflow rule, not an assertion of RDF inconsistency. RDFS domain statements infer types, and multiple domains apply together; see [W3C RDF Schema](https://www.w3.org/TR/rdf-schema/#ch_domain).
- **Range:** use the inspection's supported simple literal definitions, with exactly one supported named range and no object/annotation typing or complex domain. Other definitions remain unassessed. Only properties from the row model's selected import are offered; other imported definitions with the same IRI are not silently merged.
- **Values:** check exact improved-CSV strings, without datatype inference, trimming or numeric conversion. Only the exact empty string is missing. `NA`, `null`, `-` and whitespace-only cells remain values. Empty cells are counted separately; no required-value or cardinality rule is inferred. An entirely empty column cannot pass. Explicit [value rules](literal-value-rules.md) can additionally require nonempty cells or distinct nonempty strings across the column; policy 8 retains these selections and their findings. Optional [numeric intervals](literal-numeric-ranges.md) add exact decimal bounds and select policy 9. [Allowed-value lists](literal-allowed-values.md) constrain exact nonempty strings and select policy 10.

Supported literal policy (based on the [W3C XSD datatypes](https://www.w3.org/TR/xmlschema11-2/), with the restrictions below):

| Range | Local check |
|---|---|
| `xsd:string` | XML-compatible characters; lexical identifiers including leading zeros preserved. |
| Restricted integer types | Twelve built-in subtypes with exact inclusive bounds, explained failures and a 500-character input limit; see [integer policy 7](integer-literals.md). |
| `xsd:integer` | Optional sign and one or more digits; arbitrary length, no floating-point conversion. |
| `xsd:decimal` | Optional sign and decimal notation, including `.5` and `1.`; no exponent, infinity or NaN. |
| `xsd:boolean` | Exact `true`, `false`, `0`, `1`. |
| `xsd:date` | Only `YYYY-MM-DD`, years 0001–9999, with calendar/leap-year checks. Other lexical forms, timezone-bearing values and year 0000 are unassessed rather than declared XSD-invalid. |

`xsd:dateTime` and `xsd:time` additionally use temporal assessment policy 6 with explained format/calendar/clock/offset findings and counts of valid values with/without zones. See the [temporal workflow and limits](temporal-literals.md), including preserved fractional precision, year/length limits and explicit CSV-review choices.

Numeric/boolean whitespace normalization is intentionally not performed. Consequently, rejection by these literal rules does not imply rejection by all conforming XSD processors. Unknown datatypes, restrictions beyond the explicitly supported value policies, semantic appropriateness and axioms beyond the selected named-RDFS policy remain outside the check.

## Results and API

| Status | Meaning |
|---|---|
| `compatible-within-scope` | Proven domain in the selected import mode, supported simple definition, at least one checked value, and no invalid or unassessed non-empty values. Human domain review remains necessary. |
| `invalid-values` | At least one value fails a supported literal rule. Domain may still be unproven; separate reasons remain visible. |
| `needs-modeling` | No invalid-value finding, but unsupported definitions/values, unproven domain or no non-empty values prevent a positive result. |

`GET /api/jobs/:jobId/row-subject-model/properties` returns columns, properties and a revision bound to the reviewed model context, source, CSVW, import and policy. `POST /api/jobs/:jobId/row-subject-model/check-property` accepts that `revision`, zero-based `columnIndex` and `propertyIRI`, then returns the assessment. Both require completed CSV review and data-steward/admin authorization when authentication is enabled, and return `Cache-Control: no-store`.

Each check reads under the job metadata lock. Missing/stale row models and changed context return HTTP 409. Unknown properties and invalid column positions are rejected. Only one API process is coordinated by this lock. The response is not retained automatically. The separate [property review action](imported-property-review.md) now accepts an exact `assessmentRevision` from the check and explicitly applies, rejects or removes a property with retained history.

## Technical verification

Core fixtures check direct/multiple/missing/complex domains, object properties, lexical numbers/booleans, dates, missing-value policy and errors beyond preview samples. Service fixtures verify revision conflicts, stale models, unknown selections and absence of writes. The browser fixture exercises matching, failing and unproven results through real endpoints. These are implementation checks, not empirical alignment-quality evidence.

## Conditional row classes

The editor additionally provides [column observations, definition search and a bounded side-by-side comparison](mapping-assistance.md). These local additions are implemented with functional tests deferred; they do not replace the individual check or authorize a review decision.

With [conditional class rules](conditional-row-classes.md), policy `sodpub-ontology-applicability-3` for single conditions, or policy 4 for AND conditions, checks every nonempty mapped value against the actual classes of that row. A class assigned only to other rows cannot satisfy its domain. Empty values emit no literal and do not require a domain match. Reports include full-row `domainMismatchRows` and at most 20 `domainFindings`; missing or complex domain declarations remain unproven. Models without conditional rules retain their existing policies and report shapes.
