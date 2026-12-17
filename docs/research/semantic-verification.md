# RDF / SHACL implementation verification

Environment: Windows, Node.js 24.14.0, npm 11.19.1; N3 2.7.12, rdf-validate-shacl 0.6.5, Playwright 1.63.0 / Chromium. Local working tree verified on 2026-09-17; application source and these logs are not yet a published release.

| Check | Observed result |
|---|---|
| Full monorepo build | Passed: core, API, worker, frontend |
| Core suite after build | 1,093 passed, 0 failed |
| Existing API integration harness | 26 checks passed |
| Browser/API review suite | Six tests passed, including SHACL findings and metadata revalidation |
| New demo package integrity | 1,172 artifacts checked, 1,179 checksums verified, no issues |

The semantic regressions cover literal and IRI serialization, complete provenance above the old 100-change limit, preserved rule order, strict graph checks independent of prefixes, real SHACL positive/negative results, missing/wrong-type/blank fields, separate metadata graphs, empty graphs, malformed inputs, disabled remote imports, CSV/SHACL separation, packaged-shape replay and changed-input hash rejection. The end-to-end fixture has 145 applied changes and intentionally nonconformant metadata; its report retains the negative result while its CSV processing completes.

The browser/API test verifies a negative SHACL result in the Expert Quality tab, edits and materializes publication metadata, checks the refreshed SHA-256 binding and positive result, and confirms that a later malformed IRI cannot replace the last valid metadata or its SHACL evidence.

Logs are retained under `data/semantic-core-tests.log`, `data/semantic-targeted-tests.log`, `data/semantic-api-tests.log`, `data/semantic-browser-tests.log`, `data/semantic-demo-validation.log` and `data/semantic-replay.log`. Earlier review-only verification remains a historical record in [review-verification.md](review-verification.md).

These checks do not establish full SHACL implementation conformance, complete DCAT-AP.de/CSVW validation, live Camunda execution, production integration operation or research effectiveness. The profile and its limits are specified in [semantic validation](../architecture/semantic-validation.md). The [evaluation protocol](evaluation-protocol.md) is a proposed study and contains no empirical results. Remote CI on Node 22/Linux was not executed during this local verification.
