# Pilot Empirical Impact Evidence Package Layer

SODPUB 1.128.0 adds an executable empirical impact evidence package generator.

## Commands

```bash
npm run research -- pilot:empirical-impact-evidence-package
npm run research -- pilot:empirical-impact-evidence-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalImpactEvidencePackage.ts
```

## Inputs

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

## Generated Outputs

```text
data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package.json
data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package-decision.json
data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-overview.md
data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-classes.csv
data/pilot-empirical-impact-evidence-package/pilot-impact-observation-register-template.csv
data/pilot-empirical-impact-evidence-package/pilot-impact-narrative-guard.csv
data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-checklist.csv
```

## Scientific Role

This layer converts monitoring readiness into a source-backed impact evidence structure. It defines impact evidence classes, observation templates, and narrative guardrails. It explicitly prevents unsupported claims: citation, indexing, download, reuse, and impact statements remain pending until observed from named sources with date and evidence.
