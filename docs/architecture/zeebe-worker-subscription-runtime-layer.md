# Zeebe Worker Subscription Runtime Layer

SODPUB 1.38.0 adds a guarded Zeebe worker subscription runtime layer.

## Purpose

Earlier versions documented task contracts, worker IO schemas, dispatcher contracts, and runtime equivalence plans. This version moves the worker service closer to real Camunda/Zeebe execution by allowing guarded Zeebe task subscriptions when `SODPUB_WORKER_MODE=zeebe` is set.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `orchestration/zeebe-worker-subscription-runtime.json` | Zeebe subscription runtime activation guard and strategy. |
| `orchestration/zeebe-worker-handler-status.json` | Task-level Zeebe handler subscription and execution status. |
| `orchestration/zeebe-job-completion-contract.json` | Task completion and failure envelope contract. |
| `orchestration/zeebe-runtime-equivalence-checkpoint.json` | Equivalence checkpoint before production mutation handlers. |
| `orchestration/zeebe-runtime-risk-register.json` | Risks and mitigations for Zeebe-backed runtime execution. |
| `orchestration/zeebe-runtime-api-contract.json` | Worker runtime entrypoints and required Zeebe environment. |

## Runtime

Contract mode remains the default:

```text
npm run start -w @sodpub/worker
```

Guarded Zeebe mode can be enabled with:

```text
SODPUB_WORKER_MODE=zeebe ZEEBE_ADDRESS=localhost:26500 npm run start -w @sodpub/worker
```

## Current Limitation

The v1.38 worker can open subscriptions and complete task envelopes through the dispatcher. Data-changing production handlers are still guarded until equivalence tests demonstrate that Zeebe-backed execution and local API execution produce equivalent evidence packages.

## Scientific Role

This layer is important because it turns the BPMN/Zeebe part from a pure architecture contract into a guarded executable integration path while preserving reproducibility requirements.
