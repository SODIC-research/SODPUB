# Research Core Final Review Package Layer

SODPUB 1.139.0 adds a final human sign-off preparation package for the Research Core audit report.

## Commands

```bash
npm run research -- system:research-core-final-review-package
npm run research -- system:research-core-final-review-ready
```

## Runtime File

```text
services/api/src/researchCoreFinalReviewPackage.ts
```

## Inputs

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

## Generated Outputs

```text
data/research-core-final-review-package/research-core-final-review-package.json
data/research-core-final-review-package/research-core-final-review-decision.json
data/research-core-final-review-package/research-core-final-review-report.md
data/research-core-final-review-package/research-core-release-readiness-summary.md
data/research-core-final-review-package/research-core-final-review-items.csv
data/research-core-final-review-package/research-core-gap-resolution-plan.csv
data/research-core-final-review-package/research-core-final-signoff-checklist.csv
```

## Scientific Role

This layer prepares the final manual gate before external sharing. It condenses the audit report into final review items, a gap resolution plan, sign-off checklist, and release readiness summary. Repository URL, release tag, DOI, final citation metadata, and observed impact metrics remain explicit external evidence gaps until verified.
