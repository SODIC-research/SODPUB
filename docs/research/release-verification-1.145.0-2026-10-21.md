# Release verification for 1.145.0 — 2026-10-21

This records the **initial 1.145.0 candidate verification phase**: functional, Chromium and working-source Docker checks, followed by independent archive inspection and extracted-source container tests. That candidate has SHA-256 `739eaeb01613fa8ba0b320bea77f6c862ac51e7ca353080084b807af3daff6e0`; its archive and original summary are preserved under `data/releases/candidates/1.145.0-2026-10-21-739eaeb01613/`. The [finalization record](release-finalization-1.145.0-2026-10-21.md) incorporates the later recovery tests, unchanged production-source evidence and final archive checks. Final artifacts and their summary use `data/releases/1.145.0/`. No public release or empirical effectiveness is implied.

## Environment and isolation

Host checks run on Windows with Node.js 24.14.0 and Playwright 1.63.0 / Chromium. Docker Desktop uses Linux containers; the Engine reports 29.5.3. The Dockerfiles pin Node.js 24.14.0. The GitHub workflows still declare Node.js 22; local checks do not establish a successful GitHub Actions run or a separate Node.js 22 run.

Evidence is retained under `data/release-verification-1.145.0-2026-10-21/`, excluded from source packaging. API and browser fixtures create separate temporary data directories, clear external connector/account environment settings and use synthetic CSV files and local HTTP servers. Browser test servers bind to loopback ports 18080 and 5187. The demo uses a separate output directory. Docker checks create their own randomly named Compose project and temporary volumes, never the maintainer's existing application project.

The final browser harness builds a separate production frontend into a newly created temporary directory and serves it with Vite preview. Its fixture token is excluded from the normal frontend distribution. This tests bundled UI/worker behavior and avoids the Windows `ERR_NO_BUFFER_SPACE` seen during repeated development-server module loading; that earlier blank-page failure was a resource-loading error, not a demonstrated React rendering error. The fixture was also updated to inspect the delimiter after background analysis completes, instead of expecting an analyzed field in the initial acceptance response.

## Completed host checks

| Check | Result | Evidence within the verification directory |
|---|---|---|
| Complete workspace build | Passed on 1.145.0; existing Vite chunk-size advisory | `build-1.145.0.log` |
| Type checking, all four workspaces | Passed on 1.145.0 | `typecheck-1.145.0-final.log` |
| Core, research tooling and packaging regressions | 1,291 passed; zero skipped | `core-corrected.log` |
| Locked official DCAT-AP.de profile and replay | 16 passed; zero skipped | `profile-corrected.log` |
| Metadata, semantic models and connector/API workflows | 117 passed; zero skipped | `metadata-corrected.log` |
| Service monitoring and personal-workbench restart regressions | 18 passed: 17 monitoring tests and the extended workbench test; zero skipped | `monitoring-restart-regressions.log` |
| API integration | 37 checks passed | `api-integration-corrected/api-integration-test-report.json` |
| Unconfigured connector boundaries | 12 checks passed | `connectors/connector-smoke-test-report.json` |
| Configured RDF/S3 HTTP fixtures | 11 checks passed | `configured-connectors/configured-connector-test-report.json` |
| Static frontend checks | 29 checks passed | `frontend-static-final/frontend-smoke-test-report.json` |
| Generated demo package | Valid; 1,172 artifacts and 1,180 checksums, zero issues | `demo-corrected.log` |
| Independent .NET ZIP reader | All five portable RDF package entries match their sizes and SHA-256 values | `package-interop/independent-zip-reader.json` |

The new composition tests exercise a real three-job dependency chain, unavailable target histories, canonical guards, named-graph composition, collisions/cycles, actual queued retention, exact request reconciliation and original receipt preservation. Repeated package downloads must match the retained files and independent pins. Tampering, truncation, trailing bytes, wrong pins and invalid CLI arguments fail. Changing today's CSV blocks a fresh preview while the checked historical package remains readable; damaging retained N-Quads blocks every historical download.

The personal-workbench test uses distinct authenticated accounts, checks owner isolation, exact-version rescue, request reconciliation, conflicting concurrent saves and deletion tombstones without changing actual publication metadata. It also verifies refusal of a second API owner and successful acquisition after clean shutdown. Its extended restart regression requires the original monitoring events to remain readable without quarantining the store. This is not forced-crash recovery or distributed ownership testing. The workbench test is included in the 117-test suite and rerun in the 18-test targeted check; those totals overlap.

The six atomic-publication/asynchronous-execution regression checks described below are included in the 117-test workflow total, not an additional independent total.

The piveau API test now executes an actual queued transfer against a local Hub Repo fixture, checks that the operation and connector attempt share an ID, and verifies that reconciling the same request causes no second remote PUT. Other connector tests likewise use local fixtures; none establishes acceptance by a live CKAN or piveau installation.

## Browser and Docker checks

The complete Chromium run passed all 58 scenarios in 13.3 minutes, with zero skips, against the prepared 1.145.0 production build. Evidence: `browser-1.145.0.log`, `browser-1.145.0/browser-review-summary.json` and its HTML report. Coverage includes actual asynchronous CSV review, metadata validation and theme controls, semantic/class/literal/relationship editing, queued RDF output, two real composition/package-inspection cases, portal workbench behavior and desktop/mobile service-dashboard observations. The browser fixture uses synthetic data and local connector fixtures. A separate visual inspection confirmed the theme editor's vocabulary guidance and controls; this is not screenshot-baseline certification.

All 17 working-source Docker checks passed. Evidence: `data/docker-verification/sodpub-smoke-6adaa5701d88430cb75b15e021006113/report.json`; its per-command logs, monitoring before/after snapshots, browser screenshots and evidence ZIP remain in the same directory. Profile setup used eight bundled EU graphs and eighteen verified downloads, with fresh isolated volumes and no host profile snapshot. Cleanup of all test containers, volumes and network was verified.

The checks exercise the built frontend/API proxy, real CSV review and official metadata validation/replay, renewed role approvals after metadata edits, evidence download and ordinary API recreation. The optional PostgreSQL test confirms the destination and complete retained scope through the actual UI, verifies SQL delivery, stops PostgreSQL, completes another CSV job while the database is down and checks eventual delivery after recovery. A separate outage with the dashboard closed must open a persistent confirmed incident through background sampling and clear it after recovery. This is ordinary outage/restart coverage, not forced-crash or exhaustive replay testing.

Earlier attempts are retained as failed evidence: the first reached 13 checks and exposed the monitoring-history defect below; another reached 14 and found an overly exact label selector in the new audit form. The harness now selects the scope combobox by its accessible role/name and saves screenshots/text on future failures. Test-resource cleanup was verified for those attempts. One intervening attempt could not build because Docker Desktop was stopped; the daemon was restarted before repeating the test.

The broad host functional suites ran against the corrected implementation before its manifest version bump. Build, type checks, OpenAPI generation and the complete Chromium run used 1.145.0. The monitoring whitelist correction was made after the browser fixture had started and is covered separately by the final targeted restart regressions and Docker run; it changes persistence acceptance, not the browser/API contract.

## Reproduction and packaging

Primary checks use the existing project commands, with output directories isolated for this verification:

```sh
npm run build
npm run check
npm test
npm run test:dcat-profile
npm run test:metadata-publication
node --test scripts/testServiceStatus.mjs scripts/testLocalWorkbench.mjs
npm run test:review -w @sodpub/frontend
npm run test:docker
npm run release:check
npm run release:source
```

The browser command uses a separate production build and synthetic API fixture; `SODPUB_TEST_OUTPUT_DIR` selects its report directory. Docker Desktop/Engine must be running for the container checks. The source collector refuses an existing version directory and excludes runtime data, private environment files, dependencies and build outputs.

After packaging, inspect every ZIP member through the independent .NET ZIP reader, compare every size/hash with the manifest and working source, compare the inner and outer manifests, and verify the archive checksum. Extract into a new directory and repeat all 17 Docker checks from that source. The host browser driver is supplied through `NODE_PATH`; application dependencies and Linux builds are installed from the extracted lockfile by Docker. Record these later results and their evidence hashes in the adjacent verification summary without rewriting the original ZIP. Its manifest origin is a local source snapshot; this workspace has no usable Git repository, so no commit identity is asserted.

## Corrections found during verification

- Real asynchronous browser review exposed Windows `EPERM` failures while replacing a job manifest during status reads. Core JSON readers, core manifest publication and API durable JSON publication now share a per-file access guard. Manifest writes publish a flushed temporary file through atomic replacement. Windows sharing denials retry the same replacement at most eight times, with 1,585 ms of scheduled delays; unrelated/non-Windows errors propagate immediately, and no destination is deleted to force progress. Six targeted tests passed, covering concurrent complete-document reads, transient denials, bounded persistent failure, error propagation, cleanup and actual asynchronous analysis/review with original timestamp decisions. The guard coordinates cooperating readers within the existing single-API model; it is not a distributed lock or a filesystem crash guarantee.
- Historical RDF package downloads could be cancelled by unrelated current-source/operation refreshes. History invalidation now follows identity and retained-history changes, preserving the checked historical download across ordinary refreshes.
- Restarting the API could quarantine valid monitoring history: the store's strict code allowlist omitted `ownership_held`, `ownership_closing`, `ownership_lost` and `operations_publication_inspection`, which the current runtime emits. Add those four known codes while preserving rejection of unknown input. An extended real-runtime restart test failed before the fix; the corrected targeted run passes all 17 monitoring tests plus the personal-workbench test, retaining event/incident identities and reporting `recovered: false` for intact history. This does not reconstruct already quarantined history.
- The static frontend harness interpreted Windows file URLs as filesystem paths and failed all 29 checks. It now uses `fileURLToPath`.
- Older browser cases still expected synchronous RDF actions and fixed filenames. They now submit the retained queue, verify actual completion and use checked receipt-based downloads. Rule-editing cases explicitly discard unfinished inspection drafts before export and explicitly reset preserved rule inputs when testing an empty form.
- Browser outputs can be isolated using `SODPUB_TEST_OUTPUT_DIR`; the default CI artifact paths remain unchanged. Integration cases have a two-minute overall budget for multiple real queued exports, while UI expectations and individual queue polls retain shorter deadlines.
- CI and release workflows now type check all workspaces. CI source packaging invokes the same versioned source collector as local preparation, verifies the checksum and ZIP readability, and retains the file manifest and Git commit identifier.

## Scope remaining open

Live CKAN/piveau, configured Neo4j, live object storage and Zeebe interoperability are separate checks. The configured Neo4j harness explicitly skipped its environment-dependent run; its summary is not a live pass. Browser coverage uses Chromium, not a cross-browser, accessibility, visual-regression or load certification. Not every new draft form, interruption boundary or damaged-file/recovery path has been exercised. Forced-crash recovery, distributed execution and the empirical dissertation study remain open. Historical implementation records accurately state that tests were deferred at their implementation dates; this record supplies the later, bounded verification evidence.
