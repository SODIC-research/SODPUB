# Zeebe Runtime Cutover and Controlled Pilot Layer

SODPUB 1.61.0 adds a Zeebe runtime cutover and controlled pilot layer.

## Purpose

The local API pipeline is the stable execution core. Zeebe/Camunda support must not replace it until runtime parity, package validity, audit, and rollback conditions are explicit. This layer documents the staged cutover from contract mode to shadow dispatch, controlled Zeebe runtime, and pilot runtime.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `orchestration/zeebe-cutover-plan.json` | Staged plan for moving from local pipeline to Zeebe runtime. |
| `orchestration/zeebe-runtime-operational-readiness.json` | Readiness gate for controlled Zeebe runtime pilots. |
| `orchestration/zeebe-task-retry-boundary.json` | Task retry and timeout boundary for Zeebe workers. |
| `orchestration/zeebe-worker-heartbeat-policy.json` | Heartbeat and stalled-worker policy. |
| `orchestration/zeebe-variable-mapping-contract.json` | Zeebe process variable mapping contract. |
| `orchestration/zeebe-local-parity-gate.json` | Local/Zeebe parity gate. |
| `orchestration/zeebe-incident-runbook.json` | Zeebe incident response runbook. |
| `orchestration/zeebe-pilot-rollout-checklist.json` | Controlled Zeebe pilot rollout checklist. |
| `orchestration/zeebe-cutover-api-contract.json` | API contract for Zeebe cutover artifacts. |

## API

```text
GET /api/jobs/:jobId/zeebe-cutover
```

## Scientific Role

This layer directly addresses the remaining Camunda/Zeebe runtime gap. It keeps the local pipeline as the scientific reference implementation and requires evidence-based parity before a Zeebe-backed runtime can be claimed as equivalent.
