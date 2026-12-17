# Pilot Empirical Data Availability Package Layer

SODPUB 1.120.0 adds an executable empirical data availability package generator.

## Commands

```bash
npm run research -- pilot:empirical-data-availability-package
npm run research -- pilot:empirical-data-availability-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalDataAvailabilityPackage.ts
```

## Inputs

```text
data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package.json
data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package-decision.json
data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-metadata.md
data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-access-plan.md
data/pilot-empirical-repository-deposit-package/pilot-empirical-deposit-file-inventory.csv
```

## Generated Outputs

```text
data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package.json
data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package-decision.json
data/pilot-empirical-data-availability-package/pilot-data-availability-statement.md
data/pilot-empirical-data-availability-package/pilot-dataset-citation-snippets.md
data/pilot-empirical-data-availability-package/pilot-reviewer-access-note.md
data/pilot-empirical-data-availability-package/pilot-supplementary-materials-checklist.csv
data/pilot-empirical-data-availability-package/pilot-data-availability-checklist.csv
```

## Scientific Role

This layer converts repository-deposit metadata into paper- and dissertation-ready data availability artifacts. It provides statement variants, supplementary material planning, citation snippets, reviewer access guidance, and explicit manual gates for DOI insertion, final repository URLs, reviewer access mode selection, and raw-data sharing wording.
