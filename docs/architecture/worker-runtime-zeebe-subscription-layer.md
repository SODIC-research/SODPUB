# Worker Runtime and Zeebe Subscription Layer

SODPUB 1.25.0 adds a worker runtime and Zeebe subscription planning layer.

## Purpose

SODPUB already has BPMN task contracts and runtime migration artifacts. This layer makes the Camunda/Zeebe migration more concrete by defining task-level input/output schemas, subscription settings, worker error handling, dead-letter records, and replay modes.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `orchestration/worker-task-io-schema.json` | Task-level input/output and evidence artifact schema for worker execution. |
| `orchestration/zeebe-subscription-plan.json` | Zeebe task subscription plan and runtime environment requirements. |
| `orchestration/worker-error-handling-policy.json` | Retryable and non-retryable worker error policy. |
| `orchestration/worker-dead-letter-queue-template.json` | Dead-letter queue record template for failed worker tasks. |
| `orchestration/worker-replay-plan.json` | Replay modes and safety rules for failed or repeated workflow runs. |

## API

```text
GET /api/jobs/:jobId/worker-runtime
```

## Worker Service

The worker service contract mode now prints task IO schemas, subscription definitions, and error policy data. It still does not open real Zeebe subscriptions by default.

## Scientific Role

This layer moves SODPUB closer to a real Camunda-based execution model while preserving the central requirement that local API execution and Zeebe-backed execution must produce equivalent evidence packages.
