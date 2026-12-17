# Pilot Study Dossier Layer

SODPUB 1.100.0 adds an executable pilot study dossier generator.

## Commands

```bash
npm run research -- pilot:study-dossier
npm run research -- pilot:study-ready
```

## Runtime File

```text
services/api/src/pilotStudyDossier.ts
```

## Inputs

```text
data/pilot-findings-report/pilot-findings-report.json
data/pilot-baseline-comparison/pilot-baseline-comparison.json
data/pilot-baseline-comparison/pilot-baseline-comparison-decision.json
```

## Generated Outputs

```text
data/pilot-study-dossier/pilot-study-dossier.json
data/pilot-study-dossier/pilot-study-dossier-decision.json
data/pilot-study-dossier/pilot-study-dossier.md
data/pilot-study-dossier/pilot-study-dossier-metrics.csv
```

## Scientific Role

This layer consolidates findings and baseline comparison into a paper-oriented evaluation dossier. It provides section scaffolding, comparative metrics, limitation disclosure, and a writing-ready decision for the pilot study section.
