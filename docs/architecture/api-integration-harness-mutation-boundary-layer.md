# API Integration Harness Mutation Boundary Layer

SODPUB 1.84.0 extends the executable API integration harness with protected mutation-boundary coverage.

## Command

```bash
npm run test:api-integration
```

## New Covered Mutation Boundaries

The harness now checks both denied and allowed role paths for:

```text
POST /api/jobs/:jobId/data-dictionary/update
POST /api/jobs/:jobId/publication-metadata/update
POST /api/jobs/:jobId/approval/signoff
POST /api/jobs/:jobId/runtime-equivalence/compare
POST /api/jobs/:jobId/package-refresh/run
```

## Additional Read Paths

The harness reads the corresponding domain state before mutating it:

```text
GET /api/jobs/:jobId/data-dictionary
GET /api/jobs/:jobId/publication-metadata
GET /api/jobs/:jobId/approval/signoffs
```

## Scenario Count

The executable harness now runs 26 HTTP scenarios.

## Scientific Role

This layer verifies that the router-composed API not only starts and completes a job, but also enforces role boundaries around post-completion stewardship, approval, runtime-equivalence, and package-refresh mutations.
