# Pilot Empirical Analysis Package Layer

SODPUB 1.115.0 adds an executable empirical analysis package generator.

## Commands

```bash
npm run research -- pilot:empirical-analysis-package
npm run research -- pilot:empirical-analysis-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalAnalysisPackage.ts
```

## Inputs

```text
data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package.json
data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package-decision.json
```

## Generated Outputs

```text
data/pilot-empirical-analysis-package/pilot-empirical-analysis-package.json
data/pilot-empirical-analysis-package/pilot-empirical-analysis-package-decision.json
data/pilot-empirical-analysis-package/pilot-empirical-analysis-plan.md
data/pilot-empirical-analysis-package/pilot-empirical-kpi-definitions.csv
data/pilot-empirical-analysis-package/pilot-empirical-result-table-template.csv
data/pilot-empirical-analysis-package/pilot-empirical-analysis-checklist.csv
```

## Scientific Role

This layer prepares the empirical pilot for analysis without inventing results. It defines KPIs, condition contrasts, missing-data rules, visualization plans, validity threats, and result table templates. It explicitly states that no empirical effects should be reported until filled measurement data from real pilot runs are available.
