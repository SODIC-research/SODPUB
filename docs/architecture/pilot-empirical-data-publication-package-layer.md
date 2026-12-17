# Pilot Empirical Data Publication Package Layer

SODPUB 1.118.0 adds an executable empirical data publication package generator.

## Commands

```bash
npm run research -- pilot:empirical-data-publication-package
npm run research -- pilot:empirical-data-publication-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalDataPublicationPackage.ts
```

## Inputs

```text
data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package.json
data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package-decision.json
data/pilot-empirical-results-input/pilot-measurement-data.csv
data/pilot-empirical-results-computation-package/pilot-empirical-condition-kpi-summary.csv
data/pilot-empirical-results-reporting-package/pilot-empirical-results-report-draft.md
data/pilot-empirical-results-reporting-package/pilot-empirical-claims-guard.csv
```

## Generated Outputs

```text
data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package.json
data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package-decision.json
data/pilot-empirical-data-publication-package/pilot-empirical-data-codebook.md
data/pilot-empirical-data-publication-package/pilot-empirical-replication-readme.md
data/pilot-empirical-data-publication-package/pilot-empirical-publication-manifest.csv
data/pilot-empirical-data-publication-package/pilot-empirical-anonymization-checklist.csv
```

## Scientific Role

This layer prepares empirical pilot data and reporting artifacts for reproducible publication. It creates a codebook, replication README, publication manifest, anonymization checklist, license recommendation, and publication readiness decision. It deliberately keeps anonymization, consent, ethics, and data protection checks as manual gates before public release.
