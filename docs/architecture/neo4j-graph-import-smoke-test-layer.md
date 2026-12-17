# Neo4j Graph Import and Smoke-Test Layer

SODPUB 1.36.0 adds an executable Neo4j graph import and smoke-test layer.

## Purpose

SODPUB already generates RDF and graph-related evidence. This layer makes the Neo4j path operational by generating a graph model, constraints, an import script, smoke queries, an import result artifact, and API endpoints to execute and verify the graph import.

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `graph/neo4j-graph-model.json` | Neo4j graph model for runs, packages, artifacts, suggestions, quality metrics, and validation issues. |
| `graph/neo4j-import-plan.json` | Explicit Neo4j import plan and expected graph shape. |
| `graph/neo4j-readiness.json` | Readiness checks before Neo4j import. |
| `graph/neo4j-smoke-query-suite.json` | Smoke query suite for validating the imported graph. |
| `graph/neo4j-import-result.json` | Latest Neo4j import and smoke-test execution result. |
| `graph/neo4j-api-contract.json` | API contract for Neo4j graph import and smoke-test endpoints. |
| `graph/neo4j-constraints.cypher` | Neo4j constraints and indexes. |
| `graph/neo4j-import.cypher` | Generated Cypher import script. |
| `graph/neo4j-smoke-queries.cypher` | Generated Cypher smoke queries. |

## API

```text
GET /api/jobs/:jobId/neo4j
POST /api/jobs/:jobId/neo4j/import
POST /api/jobs/:jobId/neo4j/smoke
```

## Configuration

```text
NEO4J_URI=bolt://neo4j:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=sodpub-secret
```

## Scientific Role

This layer strengthens SODPUB because evidence packages can now be projected into a queryable property graph and checked through smoke queries.
