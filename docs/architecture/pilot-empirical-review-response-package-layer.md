# Pilot Empirical Review Response Package Layer

SODPUB 1.124.0 adds an executable empirical review response package generator.

## Commands

```bash
npm run research -- pilot:empirical-review-response-package
npm run research -- pilot:empirical-review-response-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalReviewResponsePackage.ts
```

## Inputs

```text
data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package.json
data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package-decision.json
data/pilot-empirical-final-submission-archive-package/pilot-final-submission-archive-readme.md
data/pilot-empirical-final-submission-archive-package/pilot-final-submission-portal-metadata.md
data/pilot-empirical-final-submission-archive-package/pilot-final-submission-file-inventory.csv
data/pilot-empirical-final-submission-archive-package/pilot-final-upload-checklist.csv
```

## Generated Outputs

```text
data/pilot-empirical-review-response-package/pilot-empirical-review-response-package.json
data/pilot-empirical-review-response-package/pilot-empirical-review-response-package-decision.json
data/pilot-empirical-review-response-package/pilot-response-to-reviewers-draft.md
data/pilot-empirical-review-response-package/pilot-reviewer-comment-matrix.csv
data/pilot-empirical-review-response-package/pilot-camera-ready-checklist.csv
data/pilot-empirical-review-response-package/pilot-revision-risk-register.csv
```

## Scientific Role

This layer prepares the post-submission review and camera-ready phase without inventing reviewer feedback. It creates a response-to-reviewers draft, placeholder reviewer comment matrix, camera-ready checklist, response principles, and revision risk register. Actual reviewer comments and revision mappings remain manual inputs after the review decision.
