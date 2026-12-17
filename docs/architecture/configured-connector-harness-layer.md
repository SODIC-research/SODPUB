# Configured Connector Harness Layer

SODPUB 1.87.0 adds an executable configured connector harness using local mock services.

## Commands

```bash
npm run test:configured-connectors
npm run test:pilot-smoke
```

## Runtime File

```text
services/api/src/configuredConnectorHarness.ts
```

## Covered Configured Connector Paths

The harness starts local mock services and verifies configured success paths for:

```text
POST /api/jobs/:jobId/ckan/publish?dryRun=false
POST /api/jobs/:jobId/rdf-store/export?dryRun=false
POST /api/jobs/:jobId/object-storage/export
```

It also verifies role boundaries for the same side-effect routes.

## Local Mock Services

| Connector | Mock behavior |
|---|---|
| CKAN | Handles `package_create` and `resource_create` action calls. |
| RDF Graph Store | Accepts `PUT /graph?graph=<namedGraph>`. |
| S3-compatible object storage | Accepts signed `PUT /<bucket>/<key>` requests. |

## Generated Reports

```text
data/configured-connectors/configured-connector-test-report.json
data/configured-connectors/configured-connector-coverage.json
data/configured-connectors/configured-connector-mock-service-contract.json
```

## Remaining Gap

Neo4j configured execution is not emulated here because it requires a Bolt-compatible disposable Neo4j service. That remains the next connector-hardening step.
