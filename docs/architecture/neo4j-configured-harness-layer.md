# Neo4j Configured Harness Layer

SODPUB 1.88.0 adds a conditional Neo4j configured harness.

## Commands

```bash
npm run test:neo4j-configured
npm run test:pilot-smoke
```

## Runtime File

```text
services/api/src/neo4jConfiguredHarness.ts
```

## Default Baseline CI Mode

Without explicit activation, the harness writes a passing report with a clear skipped status. This keeps baseline CI deterministic without requiring a Neo4j service.

## Enabled Configured Mode

To execute real Neo4j configured import and smoke-query checks:

```bash
SODPUB_RUN_NEO4J_CONFIGURED=true \
NEO4J_URI=bolt://127.0.0.1:7687 \
NEO4J_USER=neo4j \
NEO4J_PASSWORD=test-password \
npm run test:neo4j-configured
```

## Covered Enabled Paths

```text
POST /api/jobs/:jobId/neo4j/import
POST /api/jobs/:jobId/neo4j/smoke
GET /api/jobs/:jobId/neo4j
```

## Generated Reports

```text
data/neo4j-configured/neo4j-configured-test-report.json
data/neo4j-configured/neo4j-configured-coverage.json
data/neo4j-configured/neo4j-configured-environment-contract.json
```

## Scientific Role

This layer closes the documented Neo4j gap from the configured connector harness by making the Bolt-based connector test explicit, reproducible, and opt-in for environments that provide a disposable Neo4j service.
