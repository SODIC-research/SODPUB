# Worker Dispatcher and Task-Envelope Simulation Layer

SODPUB 1.27.0 adds a worker dispatcher and task-envelope simulation layer.

## Purpose

SODPUB already documents worker handlers and Zeebe subscriptions. This layer defines how a task is dispatched, how required variables are validated, how output envelopes look, and how dispatch lifecycle events are audited.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `orchestration/worker-dispatcher-contract.json` | Contract-dispatch mapping for task types, handlers, variables, and planned evidence writes. |
| `orchestration/worker-dispatch-simulation-result.json` | Deterministic dispatch simulation for all BPMN task types. |
| `orchestration/worker-variable-validation-schema.json` | Required variable schema for each worker task. |
| `orchestration/worker-task-output-envelope-schema.json` | Output envelope schema for completed, failed, skipped, and human-gated worker tasks. |
| `orchestration/worker-dispatch-audit-template.json` | Audit event templates for worker dispatch lifecycle events. |

## API

```text
GET /api/jobs/:jobId/worker-dispatcher
```

## Worker Service

The worker service contract mode now exposes dispatcher contracts, dispatch simulation results, and variable validation schemas.

## Scientific Role

This layer moves SODPUB closer to executable BPMN workers by defining deterministic dispatch behavior before real Zeebe task subscriptions are activated.
