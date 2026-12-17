# Codebase Maintainability and Refactoring Governance Layer

SODPUB 1.62.0 adds a codebase maintainability and refactoring governance layer.

## Purpose

SODPUB has grown into a large research-software prototype with many artifact domains. This layer documents module boundaries, file-size risks, refactoring priorities, dead-code review, test coverage gaps, naming conventions, ownership, and maintainability readiness.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `maintainability/architecture-layer-index.json` | Architecture layer index for codebase navigation. |
| `maintainability/module-boundary-map.json` | Module boundary map for pipeline, API, frontend, worker, and connectors. |
| `maintainability/source-file-size-report.json` | Source file size report for refactoring prioritization. |
| `maintainability/refactoring-backlog.json` | Prioritized refactoring backlog. |
| `maintainability/dead-code-review-plan.json` | Dead-code and duplicate-contract review plan. |
| `maintainability/test-coverage-roadmap.json` | Roadmap for unit, integration, end-to-end, runtime, and security tests. |
| `maintainability/naming-convention-guide.json` | Naming conventions for artifacts, factories, endpoints, and readiness gates. |
| `maintainability/code-ownership-matrix.json` | Maintainer and reviewer ownership matrix. |
| `maintainability/maintainability-risk-register.json` | Maintainability risk register. |
| `maintainability/maintainability-readiness-gate.json` | Readiness gate for maintainability claims. |
| `maintainability/maintainability-api-contract.json` | API contract for maintainability artifacts. |

## API

```text
GET /api/jobs/:jobId/maintainability
```

## Scientific Role

This layer makes the prototype's technical debt explicit instead of hiding it. It supports future publication, repository release, and pilot deployment by documenting what must be refactored and how maintainability should be evaluated.
