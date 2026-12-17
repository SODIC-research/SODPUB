# Reuse Package Design

SODPUB v0.7.0 extends the evidence package with reuse-oriented metadata artifacts. The goal is to make every process run useful both for human reviewers and for automated research reuse.

## Added artifacts

- `metadata/datapackage.json` provides a Frictionless-style tabular data package preview. It describes the improved CSV, delimiter, column names, inferred datatypes and required fields.
- `reproducibility/ro-crate-metadata.json` provides RO-Crate-oriented metadata for research object reuse.
- `reproducibility/spdx-lite.json` provides a minimal software bill-of-materials style description of the generated package.
- `provenance/workflow-trace.json` normalizes workflow events into an analysis-friendly trace.
- `connectors/portal-connector-contract.json` defines how portal connectors should behave without mixing evidence generation and remote publication side effects.
- `validation/evaluation-snapshot.json` extracts the main run-level indicators for empirical comparison across process executions.

## Design rationale

The evidence package remains the primary scientific artifact. Additional packaging formats are generated from the same internal run state and do not replace CSVW, DCAT, PROV-O or SHACL. This separation avoids vendor lock-in and keeps SODPUB suitable for evaluation studies, dissertations and GitHub-based reuse.
