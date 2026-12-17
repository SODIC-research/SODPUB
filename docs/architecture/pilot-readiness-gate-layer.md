# Pilot Readiness Gate Layer

SODPUB 1.89.0 adds an executable pilot readiness gate.

## Commands

```bash
npm run research -- pilot:readiness
npm run research -- pilot:full
```

## Runtime File

```text
services/api/src/pilotReadinessGate.ts
```

## Input Reports

```text
data/api-integration/api-integration-test-report.json
data/connector-smoke/connector-smoke-test-report.json
data/configured-connectors/configured-connector-test-report.json
data/neo4j-configured/neo4j-configured-test-report.json
data/frontend-smoke/frontend-smoke-test-report.json
```

## Generated Reports

```text
data/pilot-readiness/pilot-readiness-report.json
data/pilot-readiness/pilot-readiness-checklist.json
```

## Decision Policy

The gate passes only when all required reports are present, all reports have `passed=true`, failed scenario checks are zero, and skipped checks occur only where explicitly allowed.

The Neo4j configured harness is the only allowed skipped baseline check because real configured execution requires an external Bolt-compatible Neo4j test service.

## Scientific Role

This layer turns the growing collection of smoke and integration harnesses into a single reproducible pilot readiness decision. It keeps limitations explicit and produces machine-readable readiness evidence for pilot evaluation.
