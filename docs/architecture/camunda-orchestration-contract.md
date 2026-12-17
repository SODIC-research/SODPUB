# Camunda Orchestration Contract

SODPUB 1.2.0 introduced the orchestration contract layer described below. The current working tree also contains the later Unreleased execution adapters; their source implementation and still-pending runtime acceptance are distinguished below.

## Purpose

The local API runner remains the default execution mode. The Camunda contract layer makes the mapping between BPMN service tasks and SODPUB worker responsibilities explicit and inspectable.

## Artifacts

| Artifact | Purpose |
|---|---|
| `orchestration/camunda-task-contract.json` | Describes each BPMN service task type, expected variables, output variables, evidence artifacts, and retry policy. |
| `orchestration/worker-binding-matrix.json` | Documents which worker service is responsible for which task type. |
| `orchestration/bpmn-lint-report.json` | Checks whether the BPMN task types and the task contract are aligned. |
| `orchestration/camunda-deployment-plan.json` | Lists the steps needed to deploy the BPMN workflow and start workers. |
| `orchestration/workflow-state-machine.json` | Documents the lifecycle states used by the API and evidence package generation. |

## Current Status

The original 1.2.0 layer provided contracts without a real subscription. Later Unreleased source now implements [real Zeebe execution](zeebe-execution.md), including the retained two-section adapter and the [eight-task adapter](eight-task-zeebe.md). `services/worker/src/index.ts` selects the actual adapter through `SODPUB_WORKER_MODE=zeebe`; `zeebeExecution.ts` calls the SDK's worker creation for both versioned subscription sets. Contract mode remains a separate inspection mode.

The worker handles broker activations while computation, mutation and checkpoint ownership remain in the API. New API jobs additionally connect [sealed preparation](staged-preparation.md), [completion handoffs](staged-completion.md), [report/evidence-writer checkpoints](writer-checkpoints.md) and [initial package finalization](pipeline-finalization.md). Existing legacy bindings retain their distinct paths.

These are source implementation facts, not observed broker execution, recovery or equivalence results. Functional/API/browser/Node/Docker/broker acceptance remains scheduled for **23–30 November 2026**. Distributed ownership, generic broker-incident repair and cross-version process migration retain their documented boundaries.
