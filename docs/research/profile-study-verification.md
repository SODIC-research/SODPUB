# Official-profile and study-tool verification

Local verification completed on 2026-09-18: Windows, Node.js 24.14.0, npm 11.19.1, Playwright 1.63.0 / Chromium; N3 2.7.12, rdf-validate-shacl 0.6.5 and rdfxml-streaming-parser 3.3.0. These results describe the local working tree, not a published source release or remote CI run.

| Check | Result |
|---|---|
| Monorepo build | Core, API, worker and frontend passed |
| Core tests | 1,102 passed, 0 failed |
| Official DCAT-AP.de profile integration tests | 14 passed, 0 failed |
| Existing API integration harness | 26 checks passed |
| Browser/API review and metadata suite | Six tests passed |
| Fresh demo package integrity | 1,172 artifacts checked; 1,179 checksums verified; no issues |
| Clean official-profile cache download | All 26 files verified against the final lock |
| Official assessment of fresh default demo and replay | Both completed with the expected negative result: missing distribution license |

The official-profile tests exercise the full locked shape set, all 16 direct vocabulary imports, generated positive metadata, missing fields, invalid IRI/literal kinds, unknown controlled concepts, incorrect HTTPS aliases, German contact/period constraints, empty and malformed graphs, external assessment snapshots, CLI exit status and tamper rejection. The normalized EU vocabulary tests distinguish reordered/duplicate RDF statements from actual graph changes and reject blank-node inputs outside the normalization method's scope.

The study tests cover known reference arithmetic, false repairs and introduced errors, ambiguous edits, undefined denominators, unchanged output, natural/seeded and header/cell separation, row sorting, broken IDs/dimensions, incomplete or conflicting references, hash mismatch, CLI failure categories and allocation balance. All reference observations are synthetic and explicitly labelled. No actual assessor study or participant evaluation occurred.

Two setup failures were resolved during verification: a volatile EU endpoint changed XML statement order (the RDF graph was identical), and Playwright initially looked in its default browser cache instead of the existing `data/playwright-browsers` directory. The final profile cache was rebuilt from the network successfully, and the browser suite passed with `PLAYWRIGHT_BROWSERS_PATH` set to that existing cache.

Logs: `data/profile-study-build.log`, `data/profile-study-core-build.log`, `data/profile-study-core-tests.log`, `data/official-dcat-tests.log`, `data/profile-study-api-tests.log`, `data/profile-study-browser-tests.log`, `data/profile-study-demo-validation.log`, `data/official-dcat-demo-assessment.log` and `data/official-dcat-demo-replay.log`. The separate demo assessment is retained under `data/official-dcat-demo-assessment`. Historical verification is in [semantic-verification.md](semantic-verification.md).

The explicit limitations are described in [official DCAT validation](../architecture/official-dcat-validation.md), [study tools](study-tools.md) and [implementation status](../implementation-status.md). No live Camunda, portal ingestion, hosted-validator equivalence, full normative certification, public source publication or empirical effectiveness is established by these checks.
