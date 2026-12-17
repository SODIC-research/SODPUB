# Pilot Empirical Synthesis Layer

SODPUB 1.97.0 adds an executable pilot empirical synthesis generator.

## Commands

```bash
npm run research -- pilot:empirical-synthesis
npm run research -- pilot:empirical-ready
```

## Runtime File

```text
services/api/src/pilotEmpiricalSynthesis.ts
```

## Inputs

```text
data/pilot-evaluation-metrics/pilot-evaluation-summary.json
data/pilot-observation-analysis/pilot-observation-metrics.json
data/pilot-observation-analysis/pilot-observation-decision.json
data/pilot-participant-feedback/pilot-participant-feedback-metrics.json
data/pilot-participant-feedback/pilot-participant-feedback-decision.json
```

## Generated Outputs

```text
data/pilot-empirical-synthesis/pilot-empirical-synthesis.json
data/pilot-empirical-synthesis/pilot-empirical-synthesis-decision.json
data/pilot-empirical-synthesis/pilot-empirical-synthesis.csv
```

## Scientific Role

This layer combines technical readiness, observation-based friction, and participant-reported feedback into one empirical pilot interpretation. It is the bridge from generated pilot artefacts to publishable pilot-study findings.
