# Editable Review and RDF Contract Validation

SODPUB 1.1.0 improves the human-in-the-loop part of the workflow.

## Editable Review Values

Operators can now edit the proposed `newValue` of each suggestion before submitting the review. This is important because automatic repair rules can detect likely improvements, but some public-sector datasets require domain interpretation.

The pipeline records:

- original value
- proposed value
- final reviewed value
- acceptance decision
- rationale
- whether the value was edited during review

The new ledger artifact is:

```text
provenance/review-decision-ledger.json
```

## Review Summary

The new summary artifact is:

```text
provenance/review-summary.json
```

It reports accepted, rejected, edited decisions, rationale coverage, and low-confidence accepted suggestions.

## RDF Contract Validation

SODPUB now generates lightweight RDF contract checks for generated semantic artifacts:

```text
validation/rdf-contract-validation.json
validation/dcat-ap-de-field-coverage.json
```

These checks are not a replacement for a full SHACL engine or official DCAT-AP.de validator. They are intended as transparent, reproducible first-line checks inside each evidence package.
