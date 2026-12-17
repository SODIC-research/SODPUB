# API Integration Harness Design Layer

SODPUB 1.82.0 adds an API integration harness design and route-coverage layer.

## Purpose

Version 1.81.0 reduced the API bootstrap to a composition root. Version 1.82.0 defines the integration harness needed to verify the router-composed runtime through authenticated HTTP scenarios.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/api-integration-harness-runtime-plan.json` | Runtime plan for executable API integration testing. |
| `api-router/api-integration-harness-route-coverage-matrix.json` | Router group coverage matrix for API integration testing. |
| `api-router/api-integration-harness-auth-fixture-contract.json` | Test auth fixture and role boundary contract. |
| `api-router/api-integration-harness-smoke-scenario-catalog.json` | Smoke scenario catalog for API integration testing. |
| `api-router/api-integration-harness-assertion-policy.json` | Assertion policy for API integration tests. |
| `api-router/api-integration-harness-ci-contract.json` | CI contract for API integration harness execution. |
| `api-router/api-integration-harness-readiness-gate.json` | Readiness gate for executable harness implementation. |
| `api-router/api-integration-harness-api-contract.json` | API contract for API integration harness artifacts. |

## API

```text
GET /api/jobs/:jobId/api-integration-harness
```

## Covered Scenario Groups

The harness design covers job lifecycle, readiness route sweeps, artifact download safety, connector fail-closed behavior, evaluation exports, auth role boundaries, audit events, and evidence validation.

## Scientific Role

This layer converts the router-composed architecture into a testable experimental surface. It defines which API scenarios must be proven before SODPUB can be used as a pilot-ready publishing workflow prototype.
