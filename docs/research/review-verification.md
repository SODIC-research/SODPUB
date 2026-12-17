# Verification of CSV integrity, scoring and individual review

Historical verification of the CSV/review iteration. The subsequent RDF/SHACL implementation and current test counts are recorded in [semantic-verification.md](semantic-verification.md); the limitations below describe the earlier snapshot.

Local verification on 2026-09-17: Windows, Node.js 24.14.0, npm 11.19.1, Chromium through Playwright 1.63.0. The public repository does not yet contain this application source or these test artifacts.

| Check | Result |
|---|---|
| `npm run build` | Core, API, worker and frontend compile/build successfully |
| Core suite (`node --test packages/core/dist/*.test.js` after build) | 1,078 passed, 0 failed |
| API integration harness | 26 passed, 0 failed |
| `npm run test:review -w @sodpub/frontend` after build | 5 passed, 0 failed |
| New demo package integrity | 1,170 required artifacts checked, 1,177 checksums verified, no issues |

Core regressions include duplicate header values, suffix collisions, empty/prototype-shaped labels, quoted delimiters, multiline content, blank observations, invalid encoding, malformed widths, composed cell changes, stale/conflicting targets, invalid decisions, no-op approvals, observed metadata scoring and method-version compatibility. A complete pipeline fixture checks original preservation, mixed decisions, changeset/ledger agreement and the score method.

The browser suite starts the real API in an isolated temporary directory and covers:

1. Mixed accept/reject decisions, edited target with mandatory reason, mode switch, an injected HTTP failure, retry, persisted CSV/ledger/changeset, evaluation export, authenticated ZIP download and saved history after reload.
2. Explicit completion with zero suggestions.
3. More than four proposals, bulk selection without submission, all-rejected completion, unchanged data indicators and rejection of repeated completion.
4. Malformed/duplicate/unknown decisions and header collisions rejected without completing or writing review evidence.
5. Invalid-width upload returning 422 and recording a failed job.

`npm run test:review` builds core/API first. Install Chromium with `npx playwright install chromium`; an optional `PLAYWRIGHT_BROWSERS_PATH` can select its storage directory. CI installs Chromium and runs the browser suite after its build. `npm run validate:demo` builds the core, creates a fresh run and validates that exact run on Windows and Unix without shell-specific file selection.

Local logs: `data/review-core-tests.log`, `data/review-api-tests.log`, `data/review-browser-tests.log` and `data/review-demo-validation.log`. They are working evidence, not a public release attestation. The existing CI Node 22/Linux matrix has been updated but was not executed remotely during this work. No live Camunda, SHACL engine, CKAN, Neo4j or external RDF-store deployment was verified. Package integrity does not validate every generated plan or establish semantic conformance.
