# Pilot Empirical Impact Report Package Layer

SODPUB 1.129.0 adds an executable empirical impact report package generator.

## Commands

```bash
npm run research -- pilot:empirical-impact-report-package
npm run research -- pilot:empirical-impact-report-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalImpactReportPackage.ts
```

## Inputs

```text
data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package.json
data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package-decision.json
data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-overview.md
data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-classes.csv
data/pilot-empirical-impact-evidence-package/pilot-impact-observation-register-template.csv
data/pilot-empirical-impact-evidence-package/pilot-impact-narrative-guard.csv
data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-checklist.csv
```

## Generated Outputs

```text
data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package.json
data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package-decision.json
data/pilot-empirical-impact-report-package/pilot-impact-report-draft.md
data/pilot-empirical-impact-report-package/pilot-impact-summary-table-template.csv
data/pilot-empirical-impact-report-package/pilot-impact-report-claim-limits.csv
data/pilot-empirical-impact-report-package/pilot-impact-dissemination-text-blocks.csv
data/pilot-empirical-impact-report-package/pilot-impact-report-checklist.csv
```

## Scientific Role

This layer prepares conservative impact report artifacts from source-backed impact evidence structures. It creates report sections, summary table templates, risky-claim replacements, and dissemination text blocks. Observed citation, indexing, usage, and reach values must remain pending until manually inserted from named sources.
