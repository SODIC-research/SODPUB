# Research Core Audit Report Package Layer

SODPUB 1.138.0 adds a final reviewer-facing audit report package for the Research Core traceability matrix.

## Commands

```bash
npm run research -- system:research-core-audit-report-package
npm run research -- system:research-core-audit-ready
```

## Runtime File

```text
services/api/src/researchCoreAuditReportPackage.ts
```

## Inputs

```text
data/research-core-traceability-matrix-package/research-core-traceability-matrix-package.json
data/research-core-traceability-matrix-package/research-core-traceability-matrix-decision.json
data/research-core-traceability-matrix-package/research-core-release-capsule-audit-summary.md
data/research-core-traceability-matrix-package/research-core-claim-traceability-matrix.csv
data/research-core-traceability-matrix-package/research-core-command-evidence-traceability.csv
data/research-core-traceability-matrix-package/research-core-artifact-provenance-chain.csv
data/research-core-traceability-matrix-package/research-core-traceability-checklist.csv
```

## Generated Outputs

```text
data/research-core-audit-report-package/research-core-audit-report-package.json
data/research-core-audit-report-package/research-core-audit-report-decision.json
data/research-core-audit-report-package/research-core-audit-report.md
data/research-core-audit-report-package/research-core-audit-one-pager.md
data/research-core-audit-report-package/research-core-audit-findings.csv
data/research-core-audit-report-package/research-core-evidence-gap-register.csv
data/research-core-audit-report-package/research-core-reviewer-question-audit.csv
data/research-core-audit-report-package/research-core-audit-checklist.csv
```

## Scientific Role

This layer condenses the Research Core traceability matrix into a final reviewer-facing audit report. It lists audit findings, evidence gaps, reviewer question answers, and final audit checks. It keeps repository URL, release tag, DOI, final citation metadata, and observed impact metrics as explicit manual evidence gaps until verified.
