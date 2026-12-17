# Executable API Integration Harness Layer

SODPUB 1.83.0 adds the first executable API integration harness.

## Runtime Files

```text
services/api/src/createApp.ts
services/api/src/apiIntegrationHarness.ts
```

## Command

```bash
npm run test:api-integration
```

## Covered Initial Scenarios

The first executable harness covers:

1. Authentication boundary rejection for missing tokens.
2. Authenticated health route access.
3. CSV upload through `POST /api/jobs`.
4. Review completion through `POST /api/jobs/:jobId/review`.
5. Readiness artifact access through `GET /api/jobs/:jobId/api-integration-harness`.
6. Safe artifact download.
7. Path traversal rejection.
8. CKAN dry-run publication.
9. Dissertation evaluation aggregation.
10. Evaluation CSV export.

## Generated Reports

```text
data/api-integration/api-integration-test-report.json
data/api-integration/api-integration-route-coverage.json
data/api-integration/api-integration-audit-event-summary.json
```

## Remaining Harness Work

The first executable harness intentionally focuses on the critical end-to-end smoke path. Future harness phases should add deeper coverage for stewardship mutation, approval signoff mutation, runtime equivalence recomputation, and connector execution with configured external test services.
