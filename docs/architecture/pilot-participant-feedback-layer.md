# Pilot Participant Feedback Layer

SODPUB 1.96.0 adds an executable participant feedback analysis generator.

## Commands

```bash
npm run research -- pilot:participant-feedback
npm run research -- pilot:feedback-ready
```

## Runtime File

```text
services/api/src/pilotParticipantFeedback.ts
```

## Input

```text
data/pilot-participant-feedback/pilot-participant-feedback-workbook.json
```

## Generated Outputs

```text
data/pilot-participant-feedback/pilot-participant-feedback-metrics.json
data/pilot-participant-feedback/pilot-participant-feedback-decision.json
data/pilot-participant-feedback/pilot-participant-feedback-rows.csv
```

## Decision Values

```text
pilot-participant-feedback-pending
pilot-participant-feedback-accepted
pilot-participant-feedback-needs-action
```

## Scientific Role

This layer adds participant-reported usability, transparency, controllability, evidence trust, workload, and reuse intention to the pilot evaluation chain. It complements observation-based friction metrics with role-specific subjective feedback.
