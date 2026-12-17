# Pilot Observation Analysis Layer

SODPUB 1.95.0 adds an executable pilot observation analysis generator.

## Commands

```bash
npm run research -- pilot:observation-analysis
npm run research -- pilot:observation-ready
```

## Runtime File

```text
services/api/src/pilotObservationAnalysis.ts
```

## Input

```text
data/pilot-rehearsal-execution/pilot-rehearsal-observation-workbook.json
```

## Generated Outputs

```text
data/pilot-observation-analysis/pilot-observation-metrics.json
data/pilot-observation-analysis/pilot-observation-decision.json
data/pilot-observation-analysis/pilot-observation-rows.csv
```

## Decision Values

```text
pilot-observation-analysis-pending
pilot-observation-analysis-accepted
pilot-observation-analysis-blocked
```

## Scientific Role

This layer turns the observed pilot session workbook into quantitative friction metrics and explicit blocker decisions. It bridges the planned rehearsal protocol and the empirical analysis phase.
