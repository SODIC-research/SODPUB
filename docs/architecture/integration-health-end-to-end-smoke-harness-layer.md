# Integration Health and End-to-End Smoke Harness Layer

SODPUB 1.60.0 adds an integration health and end-to-end smoke harness layer.

## Purpose

Earlier versions prepared production operations, security, connectors, and public release artifacts. This layer addresses the remaining integration-hardening gap by documenting external endpoint states, non-destructive health probes, smoke tests, runtime configuration, controlled pilot procedure, failure modes, and acceptance criteria.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `integration/integration-endpoint-registry.json` | Registry of local and production integration endpoints. |
| `integration/connector-health-probe-plan.json` | Health probe plan for CKAN, RDF store, Neo4j, object storage, and Zeebe. |
| `integration/integration-smoke-test-matrix.json` | Smoke-test matrix for local, connector, release, and security flows. |
| `integration/runtime-config-checklist.json` | Runtime configuration checklist for external systems. |
| `integration/end-to-end-pilot-scenario.json` | Controlled pilot scenario across roles and connectors. |
| `integration/integration-failure-mode-register.json` | Expected failure modes and required behavior. |
| `integration/integration-acceptance-criteria.json` | Acceptance criteria for controlled integration pilots. |
| `integration/integration-readiness-gate.json` | Readiness gate for integration state completeness. |
| `integration/integration-api-contract.json` | API contract for integration health artifacts. |

## API

```text
GET /api/jobs/:jobId/integration-health
```

## Scientific Role

This layer makes deployment and integration evaluation reproducible. It clarifies which external systems are optional, how they are checked, how failures should behave, and what must pass before a controlled pilot can be claimed.
