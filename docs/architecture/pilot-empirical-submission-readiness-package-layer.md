# Pilot Empirical Submission Readiness Package Layer

SODPUB 1.122.0 adds an executable empirical submission readiness package generator.

## Commands

```bash
npm run research -- pilot:empirical-submission-readiness-package
npm run research -- pilot:empirical-submission-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalSubmissionReadinessPackage.ts
```

## Inputs

```text
data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package.json
data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package-decision.json
data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-overview.md
data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-results-section.md
data/pilot-empirical-manuscript-integration-package/pilot-empirical-methods-data-availability-insert.md
data/pilot-empirical-manuscript-integration-package/pilot-empirical-tables-and-supplements-map.csv
data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-checklist.csv
```

## Generated Outputs

```text
data/pilot-empirical-submission-readiness-package/pilot-empirical-submission-readiness-package.json
data/pilot-empirical-submission-readiness-package/pilot-empirical-submission-readiness-package-decision.json
data/pilot-empirical-submission-readiness-package/pilot-submission-title-abstract-keywords.md
data/pilot-empirical-submission-readiness-package/pilot-submission-cover-letter-draft.md
data/pilot-empirical-submission-readiness-package/pilot-submission-readiness-report.md
data/pilot-empirical-submission-readiness-package/pilot-submission-artifact-manifest.csv
data/pilot-empirical-submission-readiness-package/pilot-submission-checklist.csv
data/pilot-empirical-submission-readiness-package/pilot-submission-blinding-checklist.csv
```

## Scientific Role

This layer converts manuscript-ready empirical artifacts into a venue-submission readiness package. It drafts submission metadata, a cover letter, artifact manifest, submission checklist, blinding checklist, and submission risk register while preserving manual gates for venue formatting, double-blind checks, DOI/repository replacement, and final empirical claim validation.
