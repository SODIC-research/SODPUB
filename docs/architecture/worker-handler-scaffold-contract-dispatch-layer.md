# Worker Handler Scaffold and Contract-Dispatch Layer

SODPUB 1.26.0 adds a worker handler scaffold and contract-dispatch layer.

## Purpose

SODPUB already has worker task IO schemas and Zeebe subscription plans. This layer makes the next runtime step more concrete by defining task-type to handler-name mappings, simulation behavior, evidence write rules, and acceptance criteria for moving from scaffolded workers to real Zeebe subscriptions.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `orchestration/worker-handler-registry.json` | Task-type to handler-name registry for future Zeebe execution. |
| `orchestration/worker-handler-implementation-plan.json` | Phased implementation plan for handler scaffolding, local dispatch, Zeebe subscriptions, and equivalence testing. |
| `orchestration/worker-task-simulation-plan.json` | Contract-dispatch simulation plan for worker tasks. |
| `orchestration/worker-evidence-write-contract.json` | Evidence writing rules and path boundaries for worker execution. |
| `orchestration/worker-runtime-acceptance-criteria.json` | Acceptance criteria for moving from scaffold to runtime execution. |

## API

```text
GET /api/jobs/:jobId/worker-handlers
```

## Worker Service

The worker service contract mode now prints the handler registry, task simulation plan, and runtime acceptance criteria in addition to task IO and subscription information.

## Scientific Role

This layer reduces the gap between a BPMN contract and real worker execution. It documents how each BPMN task will become an executable handler while preserving equivalence with the local API pipeline.
