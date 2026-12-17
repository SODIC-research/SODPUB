# Connector Health and Capability Layer

SODPUB 1.18.0 adds a connector health and capability layer.

## Purpose

SODPUB already supports optional integration points such as CKAN, Neo4j, PostgreSQL, S3-compatible object storage, RDF stores, and Camunda/Zeebe. This layer documents connector capabilities, health checks, fallback behavior, publication safety, and integration test expectations.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `connectors/connector-capability-matrix.json` | Capability matrix for CKAN, Neo4j, PostgreSQL, object storage, RDF store, and Camunda. |
| `connectors/connector-health-checklist.json` | Connector health-check checklist for configuration, reachability, credentials, safety, and auditability. |
| `connectors/connector-fallback-plan.json` | Fallback plan preserving the local evidence package when connectors fail. |
| `connectors/connector-publication-safety-matrix.json` | Connector side-effect and publication-safety matrix. |
| `connectors/connector-integration-test-plan.json` | Integration test plan for optional external connectors. |

## API

```text
GET /api/jobs/:jobId/connectors
```

## Scientific Role

The connector layer strengthens SODPUB as a real publishing workflow because external integrations are documented as auditable, testable, and safely optional instead of being hidden operational assumptions.
