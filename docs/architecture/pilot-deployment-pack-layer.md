# Pilot Deployment Pack Layer

SODPUB 1.90.0 adds an executable pilot deployment pack generator.

## Commands

```bash
npm run research -- pilot:deployment
npm run research -- pilot:release
```

## Runtime File

```text
services/api/src/pilotDeploymentPack.ts
```

## Input

```text
data/pilot-readiness/pilot-readiness-report.json
```

## Generated Reports

```text
data/pilot-deployment/pilot-deployment-checklist.json
data/pilot-deployment/pilot-operator-runbook.json
data/pilot-deployment/pilot-handover-report.json
```

## Decision Policy

The deployment pack passes only when the pilot readiness report exists, the readiness decision passed, no blocking harness failures remain, and no failed scenario checks remain.

## Operator Scope

The generated operator runbook documents baseline commands, emergency stop steps, and evidence locations. It explicitly states that pilot readiness is a prototype operational gate and not production certification.

## Scientific Role

This layer turns machine-readable pilot readiness into a practical operator-facing handover package. It supports reproducible pilot rehearsals and preserves the limitations of the evaluation setup.
