# Pilot Empirical Results Computation Package Layer

SODPUB 1.116.0 adds an executable empirical results computation package generator.

## Commands

```bash
npm run research -- pilot:empirical-results-computation-package
npm run research -- pilot:empirical-results-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalResultsComputationPackage.ts
```

## Inputs

```text
data/pilot-empirical-analysis-package/pilot-empirical-analysis-package.json
data/pilot-empirical-analysis-package/pilot-empirical-analysis-package-decision.json
data/pilot-empirical-results-input/pilot-measurement-data.csv
```

## Generated Outputs

```text
data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package.json
data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package-decision.json
data/pilot-empirical-results-computation-package/pilot-empirical-condition-kpi-summary.csv
data/pilot-empirical-results-computation-package/pilot-empirical-results-interpretation-guard.md
data/pilot-empirical-results-computation-package/pilot-empirical-results-data-quality-checklist.csv
```

## Scientific Role

This layer is the first layer that works with filled empirical measurement data. It validates the data, computes descriptive KPI summaries by publishing condition, and generates an interpretation guard. It explicitly prevents overclaiming by distinguishing pilot observations from production-readiness, broad effectiveness, connector-coverage, or causal claims.
