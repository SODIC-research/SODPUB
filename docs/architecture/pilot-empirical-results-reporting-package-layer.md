# Pilot Empirical Results Reporting Package Layer

SODPUB 1.117.0 adds an executable empirical results reporting package generator.

## Commands

```bash
npm run research -- pilot:empirical-results-reporting-package
npm run research -- pilot:empirical-reporting-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalResultsReportingPackage.ts
```

## Inputs

```text
data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package.json
data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package-decision.json
data/pilot-empirical-results-computation-package/pilot-empirical-condition-kpi-summary.csv
```

## Generated Outputs

```text
data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package.json
data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package-decision.json
data/pilot-empirical-results-reporting-package/pilot-empirical-results-report-draft.md
data/pilot-empirical-results-reporting-package/pilot-empirical-paper-result-table.csv
data/pilot-empirical-results-reporting-package/pilot-empirical-claims-guard.csv
data/pilot-empirical-results-reporting-package/pilot-empirical-reporting-checklist.csv
```

## Scientific Role

This layer converts computed empirical KPI summaries into paper- and dissertation-ready reporting artifacts. It creates a compact result table, descriptive narrative sections, claim guards, limitations, and discussion prompts. It preserves the overclaim boundary by allowing descriptive pilot observations while blocking production-readiness, broad effectiveness, connector-coverage, and unsupported causal claims.
