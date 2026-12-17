# Reviewed timestamps and times

The imported-property workflow supports `xsd:dateTime` and `xsd:time` in addition to the existing string, integer, decimal, boolean and date rules. It checks every nonempty cell, explains temporal findings, applies the explicitly accepted property/datatype to CSVW and exports unchanged typed RDF literals.

## Example workflow

1. Upload [temporal-records.csv](../../examples/datasets/temporal-records.csv). During CSV review, **reject datetime-to-date reductions** for `observedAt`: those proposals discard the clock and timezone when individually accepted. The UI's bulk acceptance skips these proposals and retains existing individual decisions; undecided reductions still need a choice. API bulk acceptance and automatic runs reject these reductions and preserve the original value. The later ontology check uses the reviewed CSV and cannot restore information from an intentionally accepted reduction.
2. Import [temporal-records.ttl](../../examples/ontologies/temporal-records.ttl). Save a row model with identifier `id`, class `https://example.org/sodpub/temporal#Record` and an HTTP(S) IRI prefix ending in `/`.
3. Under **Check imported property against a column**, check `observedAt` against the corresponding property and `openingTime` against its property. Column positions remain stable if header normalization was accepted. Each check reports two valid values with a timezone and one without.
4. Review the meaning of the missing timezone, enter reviewer/rationale and explicitly accept each property. CSVW receives `dateTime` or `time`; CSV cells and lexical identifiers stay unchanged. Existing publication approval is invalidated as with other imported assignments.
5. Generate a fresh local instance RDF export. It has three Record type assertions and six temporal literals. Fractional seconds, `Z`, numeric offsets and absent zones remain exactly as reviewed. The first row keeps subject suffix `/001`.

## Supported policy

### CSV review before mapping

`value.normalize_datetime_to_date` requires an explicit per-suggestion decision. The workbench explains the loss of clock, fractional seconds and any timezone in German and English. “Select all: accept” leaves undecided reductions pending and preserves previous individual accept/reject choices. “Select all: reject” also rejects reductions. Neither action submits the review.

For existing API clients, `POST /api/jobs/:jobId/review` with `{ "acceptAll": true }` completes the review but records reductions as rejected, with a preservation rationale. CLI/batch automatic completion uses the same rule and still records automatic mode. A supplied `decisions[]` entry can explicitly accept a reduction; the API does not infer human participation from such a request.

Composed proposals are atomic: if trimming and date reduction occur in one proposal, bulk/automatic rejection preserves the entire original cell, including whitespace. The rule is checked in both `rule` and `rules`, including retained legacy proposals. Other transformations keep their existing behavior. Decision ledgers, saved decisions and changesets reflect the actual choice. Existing completed packages remain unchanged; this protection applies to newly completed reviews.

### Literal validation

The syntax follows the relevant [W3C XSD dateTime](https://www.w3.org/TR/xmlschema11-2/#dateTime) and [time definitions](https://www.w3.org/TR/xmlschema11-2/#time), with explicit local limits:

| Input | Handling |
|---|---|
| `YYYY-MM-DDThh:mm:ss` / `hh:mm:ss` | Required form; uppercase `T` for timestamps, seconds required. |
| Fractional seconds | Optional point followed by digits; preserve all digits without floating-point or millisecond conversion. |
| Timezone | Optional uppercase `Z` or signed `hh:mm` offset, up to ±14:00. No named zones or guessed local timezone. |
| Calendar | Years 0001–9999, valid month/day and Gregorian leap-year rules. Other year forms are unassessed. |
| Clock | Hours 00–23, minutes/seconds 00–59; also permit 24:00:00 with only zero fractional digits. Preserve that spelling. |
| Empty cell | Count separately and omit the RDF literal. An entirely empty column cannot be accepted. |
| Whitespace / alternate formats | Reject under this local policy; no trimming, date repair or locale guessing. |
| Length | At most 500 characters per temporal value; longer values are unassessed. |

This is a bounded lexical check, not full XSD conformance, a daylight-saving validity check, timezone conversion, timestamp ordering or a temporal constraint between columns. In particular, a value without an offset is not assumed to be UTC. Existing `xsd:date` behavior remains unchanged.

## Review and export evidence

Temporal range assessments use `sodpub-ontology-applicability-6` and `literalPolicyVersion: sodpub-temporal-literal-1`, including models with multiple or conditional classes. Previous ranges retain their earlier method versions and report shapes. Direct/per-row domain checks still apply. The property-options revision includes the temporal policy so an old open check cannot authorize a newly supported range.

`temporalCounts.withTimezone` and `withoutTimezone` count valid nonempty values only. Invalid or unassessed findings carry a reason: `temporal-format`, `temporal-calendar`, `temporal-clock`, `temporal-offset`, `temporal-year-scope` or `temporal-length`. All rows contribute to counts; at most 20 findings are displayed, with data-row numbers and values truncated to 200 characters. Invalid or unassessed values block acceptance. Explicit rejection remains available.

Accepted decisions retain the assessment and CSVW datatype in the existing application evidence. The application-level method still describes the row-class policy, while each temporal assessment retains its own lexical policy. Current export access revalidates the application against the retained ontology and CSV. RDF generator `sodpub-instance-rdf-20` independently checks temporal values before serialization; old exports remain immutable. Removing a property keeps its CSVW datatype and invalidates current RDF access until a new export is generated from the remaining active assignments. No portal transfer is added.

## Verification (2026-10-14)

The subsequent timestamp-preservation change passed 30 targeted core tests, including full automatic, bulk and individual pipeline completions and ledger/changeset consistency. Two additional real API/browser scenarios verified bulk preservation, pending individual choices, retained accept/reject decisions and reload. Workspace typechecks and core/API/frontend production builds passed. These checks cover the review safeguard; the temporal mapping checks below belong to the preceding implementation.

The targeted runs passed 32 core checks and four real-endpoint API scenarios, covering temporal syntax and limits, inspection, literal applicability, conditional classes, RDF lexical preservation, retained decisions, CSVW application, publication evidence and removal. The temporal API fixture explicitly rejects the preceding datetime-to-date proposals. Existing single-, multiple- and conditional-class application scenarios also passed.

The browser scenario passed calendar/offset explanations, blocked invalid acceptance, both temporal assignments, confirmed RDF download and restored CSVW datatype after reload. Workspace typechecks, core/API builds, OpenAPI regeneration and the frontend production build passed; 198 local documentation links resolved. These checks do not constitute a full XSD conformance suite, an empirical study or a live portal test.
