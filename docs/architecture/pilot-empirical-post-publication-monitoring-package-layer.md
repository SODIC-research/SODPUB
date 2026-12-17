# Pilot Empirical Post-Publication Monitoring Package Layer

SODPUB 1.127.0 adds an executable empirical post-publication monitoring package generator.

## Commands

```bash
npm run research -- pilot:empirical-post-publication-monitoring-package
npm run research -- pilot:empirical-post-publication-monitoring-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalPostPublicationMonitoringPackage.ts
```

## Inputs

```text
data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package.json
data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package-decision.json
data/pilot-empirical-publication-release-package/pilot-publication-release-overview.md
data/pilot-empirical-publication-release-package/pilot-publication-release-notes-draft.md
data/pilot-empirical-publication-release-package/pilot-publication-release-plan.csv
data/pilot-empirical-publication-release-package/pilot-publication-identifier-register.csv
data/pilot-empirical-publication-release-package/pilot-public-artifact-sync.csv
data/pilot-empirical-publication-release-package/pilot-publication-release-checklist.csv
```

## Generated Outputs

```text
data/pilot-empirical-post-publication-monitoring-package/pilot-empirical-post-publication-monitoring-package.json
data/pilot-empirical-post-publication-monitoring-package/pilot-empirical-post-publication-monitoring-package-decision.json
data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-overview.md
data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-plan.csv
data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-metrics-schema.csv
data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-dissemination-log.csv
data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-errata-correction-gate.csv
data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-checklist.csv
```

## Scientific Role

This layer prepares post-publication monitoring without fabricating impact metrics. It defines DOI/repository/indexing/artifact-usage monitoring targets, metric definitions, dissemination logs, and errata/correction gates. DOI, indexing, citation, download, and usage signals are only valid after manual observation from named sources.
