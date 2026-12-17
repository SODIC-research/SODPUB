# Pilot Empirical Final Submission Archive Package Layer

SODPUB 1.123.0 adds an executable empirical final submission archive package generator.

## Commands

```bash
npm run research -- pilot:empirical-final-submission-archive-package
npm run research -- pilot:empirical-final-submission-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalFinalSubmissionArchivePackage.ts
```

## Inputs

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

## Generated Outputs

```text
data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package.json
data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package-decision.json
data/pilot-empirical-final-submission-archive-package/pilot-final-submission-archive-readme.md
data/pilot-empirical-final-submission-archive-package/pilot-final-submission-portal-metadata.md
data/pilot-empirical-final-submission-archive-package/pilot-final-submission-file-inventory.csv
data/pilot-empirical-final-submission-archive-package/pilot-final-upload-checklist.csv
```

## Scientific Role

This layer converts submission-readiness outputs into a final submission archive preparation package. It creates a clean archive assembly plan, portal metadata, SHA-256 file inventory, upload checklist, and manual gates for final PDF creation, double-blind metadata review, DOI/repository URL replacement, supplementary material visibility, and venue-specific final zip creation.
