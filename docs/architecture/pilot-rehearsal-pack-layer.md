# Pilot Rehearsal Pack Layer

SODPUB 1.91.0 adds an executable pilot rehearsal pack generator.

## Commands

```bash
npm run research -- pilot:rehearsal
npm run research -- pilot:rehearsal-full
```

## Runtime File

```text
services/api/src/pilotRehearsalPack.ts
```

## Input

```text
data/pilot-deployment/pilot-handover-report.json
```

## Generated Reports

```text
data/pilot-rehearsal/pilot-rehearsal-plan.json
data/pilot-rehearsal/pilot-rehearsal-observation-log-template.json
data/pilot-rehearsal/pilot-rehearsal-decision-record.json
```

## Rehearsal Scope

The rehearsal pack defines roles, a 90-minute agenda, required inputs, required outputs, a friction observation template, and an explicit rehearsal-ready decision.

## Decision Policy

The pack passes only when the pilot handover report exists and `readyForPilotDeployment=true`.

## Scientific Role

This layer translates technical pilot readiness into a structured rehearsal protocol. It gives the observer a reproducible way to capture human friction, handover issues, and evidence usability during the first operational pilot rehearsal.
