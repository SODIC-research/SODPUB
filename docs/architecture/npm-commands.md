# npm commands

Run these commands from the repository root after `npm ci` with Node.js 22 or later. The root `package.json` contains the regular development, verification and release entry points. Project identity and Florian Hahn's contact details follow the root README and citation/notice files; the Apache-2.0 branding provisions remain in README and NOTICE.

## Everyday commands

For the scheduled final verification, use the [release verification window](#release-verification-window) entry below. It reuses existing test commands and keeps their outcomes in a new per-run directory.

The existing standalone CSV CLI accepts optional `--evidence-profile dataset|full`, for example `node packages/core/dist/cli.js dataset.csv data --evidence-profile dataset`. An absent flag retains full scope. The [profile guide](evidence-profiles.md) explains original-request/replay binding and omitted references. This adds no root alias; CLI processing and output comparison remain unexecuted until the final verification window.

The operator-only [existing-container lifecycle CLI](deployment-lifecycle.md) uses `node services/api/dist/manageDeploymentLifecycle.js stop|resume|inspect|observe`. Mutation requires an exact action/request pin, explicit container bindings and exclusive-writer/stopped-external-process declarations. It adds no root alias; current observation and offline inspection never invoke stop/start, and no new lifecycle/native/guard behavior has been executed by the agent or called by build/check/dev.

The operator-only [controlled startup CLI](deployment-startup.md) uses `node services/api/dist/manageDeploymentStartup.js start|inspect|observe`. Only explicit `start` can request a single native new-project startup, with exact pins and stopped-target/local-bind-host/exclusive-writer declarations. Offline inspection/current read-only observation never retry it. No root alias is added; all new connected native/startup/project behavior remains unexecuted and is not invoked by build/check/dev.

The operator-only [first-start Compose workflow](installation-runtime.md) uses `node services/api/dist/manageInstallationRuntime.js render|verify|check` with explicit request/runtime pins and offline/local-bind-host declarations. It adds no root npm alias. `render` creates a concrete recipe, `verify` checks before-start bytes and `check` requests native read-only Compose/image observations; none starts services. These new commands have not been executed by the agent.

The Unreleased [deployment observation CLI](deployment-observations.md) uses the compiled core directly for explicit capture, offline inspection and comparison; it adds no root alias. Capture requires an exact request pin, configured Docker context and new output directory. CLI/Docker behavior remains unverified; these operations are not run by build/check/dev.

The separate [installation preservation CLI](installation-preservation.md) uses `node services/api/dist/manageInstallationPreservation.js` for explicit private creation/inspection. It retains selected original inputs, reuses the API-snapshot format and preserves unresolved coverage. The API is not started by this CLI; image export requires the operator's Docker context, while supplied-archive creation and inspection are offline. Its runtime/recovery paths remain unverified and are not invoked by build/check/dev.

The [new-directory preparation CLI](installation-materialization.md) uses `node services/api/dist/manageInstallationMaterialization.js` for `prepare`/`verify`, with exact pins, new output and explicit stopped-target confirmation. It reuses native API snapshot restoration rather than starting a service. Pre-start data verification temporarily acquires/releases target ownership metadata. Image import/start and runtime verification remain open; build/check/dev do not invoke these commands.

The source-implemented [image import CLI](installation-image-import.md) uses `node services/api/dist/manageInstallationImages.js` for explicit `import`, offline journal `inspect` and separate read-only daemon `observe`. Import requires pinned prepared input, an expected daemon ID and explicit stopped-target/exclusive-writer declarations. It emits tag-free content streams and retains uncertain outcomes; it starts no service. All new CLI/Docker behavior remains unexecuted and build/check/dev do not invoke it.

| Command | Purpose |
|---|---|
| `npm run dev` | Build core and start coordinated development API/frontend on ports 8080/5173; `r` + Enter reloads API, `q` + Enter drains/stops both. |
| `npm run build` | Build all five workspaces in dependency order, then generate selected source/output identities for all four service images. |
| `npm start` | Start the built API; use Docker or the development command for the frontend. |
| `npm run check` | Type-check all five workspaces; also parse the monitor browser script with `node --check`. |
| `npm test` | Build the core; run core tests and research command runner tests. |
| `npm run demo` | Run the sample CSV through the CLI. |
| `npm run validate:demo` | Generate and validate demo evidence. |
| `npm run doctor` | Inspect local development readiness. |
| `npm run clean` | Remove workspace build directories and the generated .sodpub-build cache. Local data and retained evidence are preserved. |

The optional [independent monitor](independent-status-monitor.md) uses its workspace commands, with no additional root alias: `npm run build -w @sodpub/monitor`, then `npm run start -w @sodpub/monitor` in a separate terminal. Its default UI is `http://127.0.0.1:5174/`; ordinary `npm run dev` still starts only API/frontend. Docker profile `monitor` requires a separate key. The monitor's runtime/browser/container behavior remains unverified for this Unreleased increment.

The development command builds core JavaScript, then runs the API TypeScript sources through tsx. Execution fingerprints use the running API's file extension (`.ts` in development, `.js` after build) when reading its companion modules. This fixes the source-runtime `ENOENT` for `src/durableJson.js`. The existing metadata/publication suite includes an isolated TypeScript API startup/restart and CSV completion regression.

The Unreleased starter owns direct hidden API/Vite children, coordinates API drain/release through a private IPC channel and waits for actual clean exit before replacement. API source changes and core `dist` changes trigger this same path; core source must still be compiled explicitly. Startup/reload failure stops the session without removing ownership or retrying indefinitely. Vite keeps the configured port strictly. See [development controls, configuration changes and limitations](../operations/local-development.md#coordinated-development-start-and-stop). The metadata/publication suite also includes isolated source-watcher, CLI, multipart, interruption and startup-refusal checks; CI adds Node 22/24 on Windows/Linux.

A responding frontend on port 5173 does not establish that the API on port 8080 has started successfully. If its access configuration or session cannot be loaded, the frontend explains the API problem and offers **Erneut laden / Reload**. It asks for a key only after the API confirms `shared-token` or `principals` mode; `local` mode requires no key. Check the API terminal output before changing credentials.

An interrupted API can retain its ownership claim. With the default `npm run dev` workspace working directory, API data is in `services/api/data`; an explicit `SODPUB_DATA_DIR` takes precedence. From the repository root, read-only inspection is `node services/api/dist/manageDataOwnership.js inspect --data-dir services/api/data`. Follow the [offline recovery procedure](api-data-ownership.md#offline-inspection-and-recovery) for the actual data directory after stopping all API and maintenance processes. Recovery is an explicit separate action; development startup does not remove retained claims.

## Verification, metadata and study tools

For new evidence packages, the compiled `node packages/core/dist/reviewedReplayCli.js` supports `inspect` and explicit `run` of the [review-bound initial CSV workflow](reviewed-csv-replay.md). It preserves original decisions/dialect, requires a pinned manifest and matching trusted core/lock files, writes only into a new separate output and records actual CSV/review comparisons plus runtime differences. No root alias is added. Complete environment/post-processing replay and runtime verification remain separate.

For [offline installation data preservation](api-data-snapshots.md), the compiled `node services/api/dist/manageDataSnapshots.js` tool provides `preview`, `create`, `inspect`, `restore`, `verify-restore` and `inspect-restore`. It uses existing ownership, exact checksums and new output directories; no npm alias is added. Stop all API/maintenance processes for mutation/verification commands. Snapshot inspection and incomplete-restore diagnostics remain independent read-only tools. See the guide for flags, sensitive contents and excluded external configuration/services.

For the acquired DWD candidate, `node scripts/prepareDwdCorpus.mjs <extracted-product.txt> <new-output-directory>` reproduces the fixed K4 selection offline. It adds no npm alias; its regressions run through `npm test`. Source licensing, archive checks and the limits of this candidate-specific sampler are documented in the [K4 provenance](../research/corpus/K4-dwd-2024.md).

For Unfallatlas K5, `node scripts/prepareAccidentCorpus.mjs <original.csv> <new-output-directory>` applies the fixed Saxony/2024 cohort and six-field selection. It also uses the existing `npm test` command without a new alias. See [K5 provenance](../research/corpus/K5-unfallatlas-2024.md) for the retained source and data license.

| Command | Purpose / prerequisites |
|---|---|
| `npm run profile:fetch` | Install eight bundled EU graphs and download eighteen remaining locked official validation assets, with checksum verification; fresh setup needs network access. |
| `npm run test:dcat-profile` | Test official profile validation and replay after building and fetching the profile. |
| `npm run test:metadata-publication` | Test metadata editing and publication gates after building and fetching the profile. |
| `npm run test:services` | Test service monitoring after building. |
| `npm run test:review` | Build core/API and run browser review tests; requires Playwright Chromium. |
| `npm run test:docker` | Check an isolated Compose project; requires Docker and Playwright Chromium. |
| `npm run test:api-integration` | Build and run the API integration harness. |
| `npm run test:frontend-smoke` | Build the frontend and run its smoke harness. |
| `npm run test:connector-smoke` | Build and run connector smoke checks. |
| `npm run test:configured-connectors` | Build and run the configured connector harness. |
| `npm run test:neo4j-configured` | Build and run the configured Neo4j harness. |
| `npm run test:pilot-smoke` | Build and run the existing combined API, connector and frontend harnesses. |
| `npm run validate:rdf -- <sodpub-output-directory>` | Revalidate the semantic evidence package after building. |
| `npm run validate:dcat-ap-de -- ...` | Run the official profile CLI; see the [validation guide](official-dcat-validation.md). |
| `npm run study:allocate -- ...` / `npm run study:score -- ...` | Run the built [study tools](../research/study-tools.md). |
| `node packages/core/dist/studyCli.js init-ratings <source.csv> <dataset-id> <row-id-column> <new-sheet.json>` | Prepare complete, unrated assessor sheets with source hashes and zero-based ID-column positions; see the [assessment guide](../research/assessment-guide.md). No new npm alias. |
| `node packages/core/dist/studyCli.js init-mapping-ratings\|capture-mappings\|score-mappings ...` | Prepare independent semantic ratings, capture suggestions and score property candidates; see the [mapping evaluation guide](../research/mapping-evaluation.md). Uses the existing CLI without additional npm scripts. |
| `node packages/core/dist/studyCli.js score-mapping-review <reference.json> <source.csv> <review.json> <csvw.json> <new-report.json>` | Score retained SODPUB decisions against independent references and verify the corresponding CSVW; pending decisions remain distinct from explicit rejection. |
| `node packages/core/dist/studyCli.js freeze\|verify\|init-runs\|analyze ...` | Freeze study evidence, prepare observations and analyze retained repair/timing outcomes; see the [empirical workflow](../research/empirical-evaluation.md). No additional npm aliases are needed. |
| `npm run batch:evaluate` | Build the core and evaluate the example dataset directory. |
| `npm run cli:catalog` | Print the general CLI command catalog. |

Connector harnesses retain their existing fixture/configuration behavior; their results do not establish a live portal deployment. See the relevant harness documentation and result files for scope.

Browser verification uses isolated API data and a separate temporary production frontend build. Build core/API first when invoking the frontend workspace command directly; `npm run test:review` performs those builds. Set `SODPUB_TEST_OUTPUT_DIR` to an absolute directory to keep JSON, HTML, screenshots and traces for a particular run; omitting it retains the default CI paths under `data/`. The normal frontend `dist` directory is not replaced with test credentials.

`npm run validate:demo -- <output-directory>` generates and verifies a new example run in the chosen directory; the default remains `data/demo`. It verifies the run just created, including artifact checksums.

## Research tasks

The 104 existing research/report tasks are defined once in [`scripts/research-tasks.json`](../../scripts/research-tasks.json). List them with:

```sh
npm run research
```

Replace earlier `npm run pilot:<name>` or `npm run system:<name>` calls with `npm run research -- pilot:<name>` or `npm run research -- system:<name>`. Examples:

```sh
npm run build
npm run research -- pilot:readiness
npm run research -- system:full-readiness-report
npm run research -- pilot:study-ready --dry-run
```

Individual report tasks consume existing evidence and require the corresponding built entry points. Combined tasks retain their previous prerequisites and output paths, including repeated steps. Preview a combined task before running it if you want to inspect its full sequence; actual execution can update its existing `data/` outputs. It stops at the first failing command and returns a nonzero exit status.

The API workspace also exposes `npm run research -w @sodpub/api -- <task>`. Both entry points resolve paths from the repository root. Task names are selected from the catalog, with no arbitrary shell input or additional positional arguments; direct CLI entry points still support their own documented arguments.

The generated reports remain research scaffolding. Running a task does not establish an empirical result, publication, DOI registration or external deposit. Historical release/archive notes describe the commands available at the time; apply the prefix migration above when following them with current source.

## Release maintenance

| Command | Purpose |
|---|---|
| `npm run api:openapi` | Build core/API and regenerate `docs/api/openapi.json`. |
| `npm run release:check` | Verify release/version, documentation and license consistency. |
| `npm run release:source` | Create the local versioned source ZIP and checksum; refuses an existing version directory. |

Version 1.145.0 is the finalized local source version; see the [release record](../releases/1.145.0.md). Updating version metadata or creating the source archive does not publish an npm package or a GitHub release.

Münster K2 corpus preparation (offline, new output directory required):

```powershell
node scripts/prepareMuensterCorpus.mjs <original.csv> <new-output-directory>
```

Uses the fixed 2024 cohort and predeclared hash selection; see [source and reproduction notes](../research/corpus/K2-muenster-2024.md).

## Release verification window

The technical verification entry is prepared for **23–30 November 2026**. It has not been run for the Unreleased changes. With dependencies and Playwright Chromium installed and Docker available, first stop local API/development processes (`q` in the coordinated development terminal). Keep the working tree unchanged while verification runs. The preflight checks conventional, configured and last-recorded data locations for ownership/barriers; it is not a system-wide process scan. Retained ownership/maintenance/restore markers require the existing offline procedure; the runner does not clear them.

```sh
npm run research -- system:verify-release
```

**This command executes tests.** It runs the existing build/type/release checks, core and official-profile suites, metadata/publication and service suites, controlled recovery, functional API and connector fixtures, frontend smoke/browser checks and isolated Docker checks. The profile setup uses the existing locked downloader with a fresh per-run cache; API/connector fixtures and the browser server retain that same selected path when clearing service configuration. Set `SODPUB_PROFILE_SOURCE_DIR` to an original retained locked-profile directory to use the downloader's verified local import instead of fetching upstream bytes. Without that selection, the existing locked download is used. Required assets are hashed and retained in `profile-inputs.json`. Browser installation remains an explicit prerequisite. Live portal acceptance and scientific survey rankings remain separate.

Each invocation creates a new `data/release-verification/<timestamp>-<id>/` directory. `intent.json` records the fixed command plan and complete verification/production source observations; `builds/` retains component identities checked against that original source and actual outputs. Each `steps/<name>/` has separate stdout/stderr logs, start/outcome records and harness evidence where supported. The Docker harness now honors the same `SODPUB_TEST_OUTPUT_DIR` convention as the browser configuration; its ordinary default output location is unchanged. Inherited service/portal/frontend configuration overrides are removed from fixture environments; environment values are not copied into the run record.

The Docker harness uses fresh image tags for its unique project. It retains `host-build-inputs.json`, Docker version/client-reported context and the built API/frontend image IDs. Before fixture traffic, after API recreation, after audit activation and at the end, it binds the actual containers to those IDs and retains their complete build-record JSON with byte hashes. Both records must match the complete selected host source inventory; that inventory is observed again before success. The API-container Node command records its version/ABI/platform. These are image/build observations: image archives and installed-vs-lock agreement still use the separate preservation/verification procedures. Test images remain in Docker until explicitly pruned; the existing container/volume/network cleanup is unchanged.

Before commands run, `source/` retains the original source ZIP, per-file manifest and SHA-256 checksum using the same collector as `release:source`. `intent.json` pins the selected manifest; `source-snapshot.json` and `result.json` identify the retained files and hashes. The complete selected source inventory and retained ZIP/manifest/checksum are rechecked before a successful outcome. A failed source capture prevents command execution. Failed or interrupted archive outputs stay in their reserved directory and are not automatically replaced.

The snapshot keeps the existing directory/name exclusions, including root/workspace runtime data, private `.env` files, dependencies, compiled output and ZIP/key/temporary files. Downloaded profile caches in runtime data are retained separately for verification. The Node version and build observations do not preserve the installed dependency/runtime/image bytes; use the [operator preservation path](../operations/operator-path.md#preserve-and-prepare-an-installation) for those original artifacts. Tests run against the pinned working tree; retaining the ZIP does not claim an extracted-source rebuild. A snapshot under a run directory is verification input, not a new published release; the finalized 1.145.0 archive is untouched.

Independent commands continue after a failure. A failed prerequisite or cancellation is recorded as `not-run`; build failure prevents dependent tests from using older compiled outputs. Source changes, changed built outputs/profile assets or failed/missing required commands prevent a successful result. The shared build inventory is repeated at the end, including added/removed source and output files. An interrupted/failed run is retained and never automatically resumed or overwritten. A fresh invocation is a separate run. A stop request prevents later commands; the runner waits for the active command to close. Its existing signal handling/cleanup remains in control. In particular, a signal sent only to the parent can leave it waiting for that command to finish. The runner adds no forced termination, process-tree cleanup or container claim recovery.

`result.json` reports command outcomes and source observations. It is not a live-portal, scientific-effectiveness or whole-release approval; inspect the retained harness reports and their skipped/external-integration scope. Runner/catalogue/test-script hashes are recorded separately because those files are outside the production component build-input manifests. A read-only command-plan view is available with `node scripts/verifyRelease.mjs plan`; it does not create a run or execute a test.
