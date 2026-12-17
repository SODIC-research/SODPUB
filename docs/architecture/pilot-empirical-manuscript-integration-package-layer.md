# Pilot Empirical Manuscript Integration Package Layer

SODPUB 1.121.0 adds an executable empirical manuscript integration package generator.

## Commands

```bash
npm run research -- pilot:empirical-manuscript-integration-package
npm run research -- pilot:empirical-manuscript-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalManuscriptIntegrationPackage.ts
```

## Inputs

```text
data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package.json
data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package-decision.json
data/pilot-empirical-data-availability-package/pilot-data-availability-statement.md
data/pilot-empirical-data-availability-package/pilot-dataset-citation-snippets.md
data/pilot-empirical-data-availability-package/pilot-reviewer-access-note.md
data/pilot-empirical-data-availability-package/pilot-supplementary-materials-checklist.csv
data/pilot-empirical-results-reporting-package/pilot-empirical-results-report-draft.md
data/pilot-empirical-results-reporting-package/pilot-empirical-paper-result-table.csv
data/pilot-empirical-results-reporting-package/pilot-empirical-claims-guard.csv
```

## Generated Outputs

```text
data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package.json
data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package-decision.json
data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-overview.md
data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-results-section.md
data/pilot-empirical-manuscript-integration-package/pilot-empirical-methods-data-availability-insert.md
data/pilot-empirical-manuscript-integration-package/pilot-empirical-tables-and-supplements-map.csv
data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-checklist.csv
```

## Scientific Role

This layer converts empirical reporting and data availability outputs into manuscript-ready inserts. It maps results, methods/data availability text, supplementary materials, reviewer notes, dataset citations, and overclaim boundaries into paper or dissertation sections while preserving the descriptive pilot-observation boundary.
