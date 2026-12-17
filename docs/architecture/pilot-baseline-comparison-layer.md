# Pilot Baseline Comparison Layer

SODPUB 1.99.0 adds an executable pilot baseline comparison generator.

## Commands

```bash
npm run research -- pilot:baseline-comparison
npm run research -- pilot:baseline-ready
```

## Runtime File

```text
services/api/src/pilotBaselineComparison.ts
```

## Inputs

```text
data/pilot-findings-report/pilot-findings-report.json
data/pilot-baseline-comparison/pilot-baseline-observations.json
```

The baseline observations file is optional before baseline data collection. When it is missing, the generator produces a pending decision and a template.

## Generated Outputs

```text
data/pilot-baseline-comparison/pilot-baseline-comparison.json
data/pilot-baseline-comparison/pilot-baseline-comparison-decision.json
data/pilot-baseline-comparison/pilot-baseline-comparison.csv
data/pilot-baseline-comparison/pilot-baseline-observations-template.json
```

## Scientific Role

This layer makes the evaluation design comparative. It provides a structured way to compare SODPUB against ad-hoc or portal-native baseline publishing using skipped steps, failed checks, evidence volume, transparency, and controllability.
