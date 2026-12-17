# Pilot Findings Report Layer

SODPUB 1.98.0 adds an executable pilot findings report generator.

## Commands

```bash
npm run research -- pilot:findings-report
npm run research -- pilot:findings-ready
```

## Runtime File

```text
services/api/src/pilotFindingsReport.ts
```

## Inputs

```text
data/pilot-empirical-synthesis/pilot-empirical-synthesis.json
data/pilot-empirical-synthesis/pilot-empirical-synthesis-decision.json
```

## Generated Outputs

```text
data/pilot-findings-report/pilot-findings-report.json
data/pilot-findings-report/pilot-findings-report.md
data/pilot-findings-report/pilot-findings-claims.csv
```

## Scientific Role

This layer converts the empirical synthesis into a structured findings scaffold for a pilot study section. It separates supported claims, limitations, evidence support, blockers, and recommended paper use.
