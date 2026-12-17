# Frontend Smoke Harness Layer

SODPUB 1.85.0 adds an executable frontend static smoke harness.

## Commands

```bash
npm run test:frontend-smoke
npm run test:pilot-smoke
```

## Runtime File

```text
apps/frontend/scripts/frontendSmokeHarness.mjs
```

## Evidence Artifacts

| Artifact | Purpose |
|---|---|
| `api-router/frontend-smoke-harness-runtime-plan.json` | Runtime plan for frontend smoke testing. |
| `api-router/frontend-smoke-harness-static-asset-contract.json` | Static asset contract for frontend smoke testing. |
| `api-router/frontend-smoke-harness-ui-coverage-matrix.json` | UI coverage matrix for frontend smoke testing. |
| `api-router/frontend-smoke-harness-accessibility-smoke-plan.json` | Accessibility-oriented static smoke plan. |
| `api-router/frontend-smoke-harness-ci-contract.json` | CI contract for frontend smoke testing. |
| `api-router/frontend-smoke-harness-readiness-gate.json` | Readiness gate for frontend smoke testing. |
| `api-router/frontend-smoke-harness-api-contract.json` | API contract for frontend smoke harness artifacts. |

## Generated Reports

```text
data/frontend-smoke/frontend-smoke-test-report.json
data/frontend-smoke/frontend-smoke-coverage.json
```

## Scope

The harness verifies the Vite build output, bundled assets, source-level coverage of central workflow API surfaces, responsive CSS, and keyboard focus styling.

## Limitations

This layer intentionally avoids browser automation dependencies. It does not replace Playwright-style rendering, visual regression, or screen reader automation.
