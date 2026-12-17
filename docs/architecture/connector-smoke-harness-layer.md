# Connector Smoke Harness Layer

SODPUB 1.86.0 adds an executable connector smoke harness.

## Commands

```bash
npm run test:connector-smoke
npm run test:pilot-smoke
```

## Runtime File

```text
services/api/src/connectorSmokeHarness.ts
```

## Covered Connector Boundaries

The harness creates and completes a deterministic job, clears connector environment variables, and verifies role-denied plus fail-closed behavior for:

```text
POST /api/jobs/:jobId/ckan/publish
POST /api/jobs/:jobId/rdf-store/export
POST /api/jobs/:jobId/neo4j/import
POST /api/jobs/:jobId/neo4j/smoke
POST /api/jobs/:jobId/object-storage/export
```

It also verifies the read-only connector overview:

```text
GET /api/jobs/:jobId/connectors
GET /api/jobs/:jobId/neo4j
```

## Generated Reports

```text
data/connector-smoke/connector-smoke-test-report.json
data/connector-smoke/connector-smoke-coverage.json
data/connector-smoke/connector-smoke-environment-matrix.json
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/connector-smoke-harness-runtime-plan.json` | Runtime plan for connector smoke testing. |
| `api-router/connector-smoke-harness-coverage-matrix.json` | Connector coverage matrix. |
| `api-router/connector-smoke-harness-environment-contract.json` | Environment contract for configured and fail-closed connector runs. |
| `api-router/connector-smoke-harness-assertion-policy.json` | Assertion policy for connector smoke tests. |
| `api-router/connector-smoke-harness-ci-contract.json` | CI contract for connector smoke testing. |
| `api-router/connector-smoke-harness-readiness-gate.json` | Readiness gate for connector smoke testing. |
| `api-router/connector-smoke-harness-api-contract.json` | API contract for connector smoke harness artifacts. |

## Scope

This layer does not execute real external connector services. It verifies the safe pilot default: unconfigured external side-effect connectors fail closed and enforce role boundaries.
