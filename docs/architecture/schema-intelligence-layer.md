# Schema Intelligence Layer

SODPUB 1.9.0 adds a schema intelligence layer.

## Purpose

CSV improvement is stronger when the tool can explain what it inferred about the dataset schema. The schema intelligence layer produces explicit artifacts for identifier candidates, column constraints, schema drift, validation planning, and foreign-key hints.

These inferred artifacts are **policies and candidates**, not an executed comparison of two actual releases. The separate [original CSV change workflow](csv-change-comparison.md) now connects an incoming file to the retained original upload of an explicitly selected job, with complete bounded source proofs, exact label/tuple comparison and optional reviewed key selection. That Unreleased implementation remains functionally unverified. It does not apply this policy automatically, infer logical dataset lineage or transfer models/approvals.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `schema-intelligence/primary-key-candidates.json` | Scores columns as possible identifiers using uniqueness, missingness, name hints, and datatype hints. |
| `schema-intelligence/column-constraint-profile.json` | Provides inferred requiredness, nullable status, datatype, uniqueness, examples, and CSVW datatype hints. |
| `schema-intelligence/schema-drift-policy.json` | Defines how future releases should handle unknown columns, missing required columns, datatype changes, nullable changes, and header renames. |
| `schema-intelligence/schema-validation-plan.json` | Defines validation steps for future dataset releases. |
| `schema-intelligence/foreign-key-candidate-hints.json` | Provides naming-based foreign-key hints that require external confirmation. |

## API

```text
GET /api/jobs/:jobId/schema-intelligence
```

## Scientific Role

The schema intelligence layer improves auditability because inferred schema decisions are no longer hidden in code. They become explicit, citable, and reusable evidence artifacts.
