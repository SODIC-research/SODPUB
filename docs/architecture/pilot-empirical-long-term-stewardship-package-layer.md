# Pilot Empirical Long-Term Stewardship Package Layer

SODPUB 1.130.0 adds an executable empirical long-term stewardship package generator.

## Commands

```bash
npm run research -- pilot:empirical-long-term-stewardship-package
npm run research -- pilot:empirical-long-term-stewardship-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalLongTermStewardshipPackage.ts
```

## Inputs

```text
data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package.json
data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package-decision.json
data/pilot-empirical-impact-report-package/pilot-impact-report-draft.md
data/pilot-empirical-impact-report-package/pilot-impact-summary-table-template.csv
data/pilot-empirical-impact-report-package/pilot-impact-report-claim-limits.csv
data/pilot-empirical-impact-report-package/pilot-impact-dissemination-text-blocks.csv
data/pilot-empirical-impact-report-package/pilot-impact-report-checklist.csv
```

## Generated Outputs

```text
data/pilot-empirical-long-term-stewardship-package/pilot-empirical-long-term-stewardship-package.json
data/pilot-empirical-long-term-stewardship-package/pilot-empirical-long-term-stewardship-package-decision.json
data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-overview.md
data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-schedule.csv
data/pilot-empirical-long-term-stewardship-package/pilot-long-term-preservation-checklist.csv
data/pilot-empirical-long-term-stewardship-package/pilot-long-term-rerun-plan.csv
data/pilot-empirical-long-term-stewardship-package/pilot-long-term-maintenance-decision-log.csv
data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-checklist.csv
```

## Scientific Role

This layer prepares long-term stewardship after impact reporting. It turns impact-report outputs into preservation checks, DOI/link monitoring cadence, reproducibility rerun planning, dependency review, and maintenance decision logs. It does not assert that stewardship checks have been executed; actual observations require dated source evidence and manual approval.
