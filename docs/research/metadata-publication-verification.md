# Metadata publication verification

Local verification on 2026-09-18: Windows, Node.js 24.14.0, npm 11.19.1, Playwright 1.63.0 / Chromium; rdf-validate-shacl 0.6.5 with the locked GovData profile. This records the local working tree, not a public release, remote CI run or live portal deployment.

| Check | Result |
|---|---|
| Monorepo build | Core, API, worker and frontend passed |
| Existing core tests | 1,102 passed |
| Official DCAT profile tests | 15 passed |
| Metadata publication API tests | Nine passed, including eight scenario subtests |
| Existing API integration harness | 26 checks passed |
| Browser/API suite | Seven passed |

The official-profile suite now includes generated contact channels, typed spatial coverage and calendar periods. Existing negative shape, vocabulary, empty/malformed graph, replay and normalization tests remain in place.

The new API suite creates an isolated job and exercises authorization, initial unvalidated state, true official conformance, replay, invalid input without mutation, competing revisions, stale results, legacy license violations, missing-cache failure/recovery, signoff invalidation and publication refusal. It damages RDF bytes, captured draft/input/lock, a profile asset and the report to confirm that approval fails closed. External connectors and databases are disabled; no remote publication occurs.

The browser suite adds the real dataset metadata editor: structured input, save/review, successful validation, retained form changes across modes, stale approval after saving, negative license findings and persistence across reload. Existing individual-review, malformed-CSV and core-SHACL scenarios also pass.

Reproduction after installing dependencies and building:

```bash
npm run profile:fetch
npm test
npm run test:dcat-profile
npm run test:metadata-publication
node services/api/dist/apiIntegrationHarness.js data/metadata-api-integration
npm run test:review -w @sodpub/frontend
```

Install Playwright Chromium if absent. Locally `PLAYWRIGHT_BROWSERS_PATH` points to `data/playwright-browsers`. Tests use temporary isolated directories; profile setup is explicit and no suite silently skips missing official assets.

Logs: `data/dcat-ui-build.log`, `data/dcat-ui-final-api-build.log`, `data/dcat-ui-core-tests.log`, `data/dcat-ui-official-tests.log`, `data/dcat-ui-api-tests.log`, `data/dcat-ui-existing-api-tests.log`, `data/dcat-ui-browser-tests.log`. Stage baseline: `data/dcat-ui-baseline`. Citation, license/branding and maintainer text in the public README draft is preserved.

The [workflow contract](../architecture/metadata-publication-workflow.md) documents the distinct core/official results, byte-bound approval, missing-profile handling, single-process concurrency and downstream publication requirements. Prior package-integrity, clean-profile-download and study-tool verification remains in [profile-study-verification.md](profile-study-verification.md); those results are historical and are not presented as a new study or deployment.
