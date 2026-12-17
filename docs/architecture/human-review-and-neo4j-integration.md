# Human Review and Neo4j Integration

SODPUB 1.0.0 strengthens two parts of the target architecture: documented human review and graph persistence.

## Human Review

The frontend now allows operators to make a decision for each generated suggestion.

Each suggestion can be:

- accepted
- rejected
- documented with a rationale

The submitted decisions are sent to the existing review API as `decisions[]`. The final evidence package contains the resulting review artifacts, including `review-decisions.json`, `changeset.json`, `human-review-matrix.json`, and `rule-results.json`.

This is important because SODPUB should not silently transform ambiguous public-sector data. Technical repairs may be automated, but semantically relevant transformations need transparent review evidence.

## Neo4j Import

The API now includes a `POST /api/jobs/:jobId/neo4j/import` endpoint.

The endpoint reads:

```text
graph/neo4j-import.cypher
```

and executes the statements against Neo4j when the following environment variables are configured:

```text
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=sodpub-password
```

If Neo4j is not configured, the endpoint returns a controlled `409` response instead of failing silently.

## Evidence Validation

The evidence validator now verifies SHA-256 checksums listed in `checksums-sha256.txt`. This means the package validator no longer checks only for file presence, but also detects tampered artifacts when checksums are available.
