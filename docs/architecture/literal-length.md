# Reviewed literal length bounds

Imported literal assignments can explicitly require inclusive minimum and/or maximum lengths of each nonempty lexical value. This supports fixed-length identifiers, postcodes and code fields without changing their spelling. The policy supplements the chosen datatype and all other selected value rules.

## Example workflow

1. Upload [literal-length.csv](../../examples/datasets/literal-length.csv) and preserve leading zeros during CSV review.
2. Import [literal-length.ttl](../../examples/ontologies/literal-length.ttl). Save a row model using identifier `id`, class `https://example.org/sodpub/length#Record` and prefix `https://example.org/records/`.
3. Check `candidate` against `ex:postcode` with **Limit literal value length**, minimum `5` and maximum `5`. The check reports one too-short value (length 3) and one too-long value (length 6). The empty cell is excluded unless the required-value rule is also selected. Acceptance is blocked; explicit rejection remains possible.
4. Select `postcode` and set the same bounds. Values `01234`, `00001` and `10115` pass. Enter reviewer, rationale and confirmation, then save the decision.
5. Reload properties and select the saved assignment: both bounds are restored. Edited bounds invalidate the assessment/confirmation; **Restore saved value rules** restores the retained policy.
6. Inspect the confirmed bounds in the [RDF preview](instance-rdf-export.md), generate the explicitly confirmed export and inspect the unchanged lexical values. Review history retains the bounds even after assignment removal.

The German and English controls explain the same rules. At least one bound is required while the switch is enabled. Bounds are integers from 0 through 1,000,000; minimum must not exceed maximum. Missing, reversed, fractional and invalid bounds block the check. Disabling the switch removes the rule.

## Counting and scope

Lengths count Unicode code points in the exact lexical cell string. Spaces, signs and leading zeros count. No trimming, case conversion, normalization, padding or numeric reformatting occurs. For example, `001` has length 3 and `+001` length 4. An emoji represented by a surrogate pair counts once; decomposed `e` plus a combining accent counts twice while precomposed accented `e` counts once. A joined emoji can contain several code points. These are neither UTF-8 byte counts nor visible-character/grapheme counts.

Exactly empty cells are excluded from length checks and use the existing required-value rule. Maximum zero rejects every nonempty value. Required, lexical uniqueness, numeric ranges, allowed lists and datatype checks remain independent; all selected rules must pass. Length applies to any supported datatype's unchanged spelling, including numeric signs and zeros.

A five-code-point postcode rule does not establish digits-only content, geographic validity or actual postal assignment. No OWL length facet or CSVW constraint is inferred or installed. This is an explicit local review policy.

## API, integrity and evidence

Property check/review requests accept `valuePolicy.lengthRange: { min?: number, max?: number }`. At least one integer bound is required; unknown fields and invalid bounds are rejected. Canonical ordering is `min`, then `max`. Both zero bounds remain explicit. Changing or omitting the selected bounds changes the assessment revision and requires a fresh confirmation.

Length-selected assessments use `sodpub-ontology-applicability-11` and `sodpub-literal-constraints-4`. Constraints add full `tooShortValues`/`tooLongValues` counts and retain at most 20 shared findings with row, reason (`value-too-short`/`value-too-long`) and measured `length`. Other selected violations share that existing finding limit. Earlier rule combinations keep their existing method versions when no length rule is selected.

Accepted mappings, application integrity, assignment history, removal evidence and instance RDF mapped-column summaries retain canonical bounds. Core RDF generation independently checks them. The length extension introduced RDF generator `sodpub-instance-rdf-23`; current generator `sodpub-instance-rdf-36` also includes [lexical rules and reusable drafts](literal-lexical.md) and [named child models](nested-resources.md), whose functional tests are deferred. A generator change requires a fresh current export while older receipts remain unchanged. The current property-options revision also changes to advertise the new capability; reload before a new check. Existing reviewed assignments without length bounds retain their earlier assessment policy.

See [local verification commands and results](../research/literal-length-verification-2026-10-15.md).
