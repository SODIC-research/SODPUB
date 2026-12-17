# SODPUB scientific resource readiness audit

**Audit date: 6 December 2026 (Europe/Berlin).** Intended paper: ESWC 2027 Resources Track, category **Workflows, Services, and APIs**, as specified by the maintainer. This is an evidence audit for that intended framing, not a certification against an independently checked 2027 call for papers.

## Executive determination

SODPUB has substantial implemented workflow, API, metadata, provenance and packaging functionality. Retained evidence demonstrates historical automated local workflows, including a production frontend/API in Docker, reviewed CSV processing, official-profile assessment and package download. It does **not** establish that the current Unreleased implementation has passed equivalent verification, that the real Zeebe adapter or institutional CKAN/piveau deployments have operated successfully, or that independent users have reproduced the resource.

Three boundaries are decisive:

1. **The local archive and the current source are different resources despite sharing version 1.145.0.** The finalized 21 October archive has 1,261 manifest-listed source files. Of those files, 1,002 remain byte-identical in the current workspace and 259 differ; none is missing. The current component build-input inventory additionally contains 438 paths absent from that archive. These are different inventory scopes, not an additive whole-repository file count.
2. **The public repository currently supplies an announcement and license, not the audited software.** The GitHub API observation on the audit date found only `README.md` and `LICENSE` on public `main`, zero releases and zero Actions runs. The public commit is not the identity of the local implementation.
3. **The verification window scheduled for 23–30 November 2026 has no evidenced completion.** The expected run root is absent, retained implementation records still describe deferred verification, and the inspected timestamp inventory contains no record dated in or after that window through the audit date. For a paper readiness decision, treat that window as **not documented as completed**, rather than as a passed campaign.

The defensible present description is a **locally implemented research prototype with version-specific historical technical verification and later compile-checked extensions**. A claim of an accessible, independently reproducible, currently verified public resource is not supported by the audited material.

## Audit method and interpretation

Only this Markdown document was created. Application code, configurations, releases and retained evidence were read without modification. No build, test suite, API workflow, replay, experiment, container, broker deployment or publication was executed. Read-only inspection included source and JSON/log reading, hashing existing artifacts, reading an existing ZIP member without extraction/execution, and public GitHub GET requests.

The following six states are reported separately for every numbered capability:

| Code | State | Admission rule |
|---|---|---|
| S | Implemented in source | Concrete current source paths and connected entry points exist. This does not establish correct execution. |
| T | Verified through executed tests | A retained executed log/report supports the stated count, date, version and scope. Test definitions and generated contracts are insufficient. |
| LW | Verified in a real local workflow | Distinguish an actual but automated local stack using synthetic inputs from ordinary operator use with real domain data. An HTTP health response alone establishes neither. |
| IR | Independently reproduced | Requires evidence of reproduction by a separate person/team. Repeated local runs, another operating system or a second ZIP-reader implementation do not establish this state. |
| PA | Publicly available | Distinguish public descriptive material, public upstream data and the actual versioned executable source/service/evidence. |
| U | Planned or unverified | Missing execution, reproduction, publication or scientific evidence remains explicit. Absence of a supplied record is not proof that no external activity ever occurred. |

**Shared version labels:** **A145** means the finalized local source archive of 21 October 2026. **WT** means the later current working tree, still declaring 1.145.0, with the component source digest below. Historical results cannot be transferred to WT without a corresponding source/output comparison and appropriate execution evidence.

**Public-observation scope:** GitHub was inspected through the connected read-only GitHub tool. These are audit-date observations, not repository files saved by this audit. Relevant primary endpoints are the [repository metadata](https://api.github.com/repos/SODIC-research/SODPUB), [main root](https://api.github.com/repos/SODIC-research/SODPUB/contents?ref=main), [release list](https://api.github.com/repos/SODIC-research/SODPUB/releases?per_page=30), [Actions runs](https://api.github.com/repos/SODIC-research/SODPUB/actions/runs?per_page=5), and [public main commit](https://github.com/SODIC-research/SODPUB/commit/401d9cdfac529f6df8689c9ef64f1222ec7be70e). Tag enumeration could not be completed through the available read endpoints; this audit does not claim that no tags exist. Unlisted deployments or other branches were not established as the release channel.

## Resource identity and evidence ledger

### Local identities

| Item | Observed identity | Repository evidence |
|---|---|---|
| Declared application version | 1.145.0 in the root and all five workspace manifests | `package.json`; `apps/frontend/package.json`; `services/api/package.json`; `services/worker/package.json`; `services/monitor/package.json`; `packages/core/package.json` |
| A145 finalization | `2026-10-21T16:32:43.596Z`; status `final-local-source`; `publicReleasePublished: false` | `data/releases/1.145.0/verification-summary.json`; `docs/research/release-finalization-1.145.0-2026-10-21.md` |
| A145 ZIP | 3,321,259 bytes; SHA-256 `0466a908979e0674611da371b9c20da3a0bc57e3bfa1d4dfc16b9960d7cfa1c8` | `data/releases/1.145.0/sodpub-1.145.0-source.zip`; adjacent `.sha256` |
| A145 source manifest | 1,261 listed files; SHA-256 `16f7a5713b820ffeb9d625bfc7a96c182f211ddd35898f8fa1c88e3fc850361b` | `data/releases/1.145.0/source-manifest.json` |
| Earlier candidate | SHA-256 `739eaeb01613fa8ba0b320bea77f6c862ac51e7ca353080084b807af3daff6e0`; not the final ZIP | `data/releases/candidates/1.145.0-2026-10-21-739eaeb01613/`; preservation record in `data/release-finalization-1.145.0-2026-10-21/candidate-preservation.json` |
| WT component source | 1,272 selected build-input files; SHA-256 `e4afcd4c96841df9dbc1aa09546a635d1d08a3b47a177193d292a5e2ad6768b4` | `.sodpub-build/api.json`, `worker.json`, `frontend.json`, `monitor.json`; inventory contract `scripts/buildIdentity.mjs` |
| Latest retained WT build | Exit 0, `2026-11-12T20:06:07.3077782Z` | `data/implementation-public-distribution-observation-2026-11-12/build-final-outcome.json`; `build-final.log` |
| Latest retained WT type check | Exit 0, `2026-11-12T20:07:32.0506286Z` | `data/implementation-public-distribution-observation-2026-11-12/check-outcome.json`; `check.log` |
| Citation metadata | 1.145.0, date-released 2026-10-21, Apache-2.0; abstract explicitly says local finalization and separate public publication | `CITATION.cff` |
| Local Git origin | A `.git` path exists, but read-only `git rev-parse`/`git log` could not resolve a usable repository or HEAD | This workspace; A145 manifest declares `origin: local-source-snapshot`. No local commit/tag is asserted. |

The audit recomputed the ZIP and source-manifest digests and checked all **22 referenced hashed evidence files** found in the final verification summary: all matched. It also read/hash-compared the **3,901 unique source/output files expected by the four current component records**: no mismatch was found. These are integrity observations of retained bytes, not fresh functional verification, signatures, or a full installed-environment attestation.

| Current component | Build identity SHA-256 | Output SHA-256 |
|---|---|---|
| API | `847fdfe8fdc60967261b916f9d03487684cd9255001f337d9faf55f1b2df8a09` | `e17a46df434102b4c925439323fd7f9ac12050e92fd7b17687b7021fca74d19c` |
| Worker | `51876e5996ff80328a7fc8c2c1179696edd8731c903ec18549eed29fc745173c` | `0f5575c444f15538b6e53e44a95ad0c5a1f98f712e9a880b1cdbe8a800596233` |
| Frontend | `9a68c0527d9e35042520e4e3f4de081f2dc0388848eb6ac469516b402c29ff17` | `0a66819e7fbd9295ddd97448bb524a076829e2537e7f11ea7ec640cf5bf799e2` |
| Monitor | `da42a75ba93613cc44693e98a229eacf10eaf2336d0620bbfed6df10402a45a1` | `bdd43abedce9e2c14cf0587cc5404679cc0b161b0b1b6401c2ffe78634f22a24` |

These records describe selected Docker-context inputs and output files, Node `v24.14.0`, Windows/x64, dependency **lockfile-only** scope, `imageDigest: not-observed`, and `signature: none`. They do not preserve or verify the entire installed dependency tree or an OCI image. Root documentation is outside that selected component-input inventory.

### Executed technical evidence

Counts below were read from actual retained test footers or structured reports, not counted from test source. They are **not additive**: full suites, targeted reruns, nested parent tests and repeated platform/container runs overlap.

| ID | Execution date / version boundary | Observed result | Exact retained evidence |
|---|---|---|---|
| T01 | 2026-10-21, initial A145 candidate preparation | Core/research/packaging: **1,291 passed**, 0 failed/skipped | `data/release-verification-1.145.0-2026-10-21/core-corrected.log` |
| T02 | 2026-10-21, same preparation phase | Metadata/model/connector/API: **117 passed**, 0 failed/skipped | `data/release-verification-1.145.0-2026-10-21/metadata-corrected.log` |
| T03 | 2026-10-21, same preparation phase | Locked official profile/replay: **16 passed**, 0 failed/skipped | `data/release-verification-1.145.0-2026-10-21/profile-corrected.log` |
| T04 | 2026-10-21 | Monitoring plus extended workbench restart: **18 passed**, 0 failed/skipped | `data/release-verification-1.145.0-2026-10-21/monitoring-restart-regressions.log` |
| T05 | 2026-10-21T08:35:43.735Z | API integration: **37/37 checks** | `data/release-verification-1.145.0-2026-10-21/api-integration-corrected/api-integration-test-report.json` |
| T06 | 2026-10-21T07:46:53.899Z | Unconfigured connector boundaries: **12/12 checks** | `data/release-verification-1.145.0-2026-10-21/connectors/connector-smoke-test-report.json` |
| T07 | 2026-10-21T07:47:07.428Z | Configured local HTTP connector fixtures: **11/11 checks** | `data/release-verification-1.145.0-2026-10-21/configured-connectors/configured-connector-test-report.json` |
| T08 | 2026-10-21T08:37:20.203Z | Static frontend: **29/29 checks** | `data/release-verification-1.145.0-2026-10-21/frontend-static-final/frontend-smoke-test-report.json` |
| T09 | Started 2026-10-21T09:23:41.765Z | Production-build Chromium: **58 expected/passed**, 0 unexpected/skipped/flaky | `data/release-verification-1.145.0-2026-10-21/browser-1.145.0/browser-review-summary.json`; sibling `browser-1.145.0.log` |
| T10 | 2026-10-21, candidate package check | Demo: **1,172 artifacts**, **1,180 checksums**, 0 issues; portable composition ZIP: **5 files** checked with .NET reader | `data/release-verification-1.145.0-2026-10-21/demo-corrected.log`; `package-interop/independent-zip-reader.json` under that directory |
| T11 | 2026-10-21T15:58:15.859Z / 15:58:03.388Z | **9 controlled-recovery scenarios** passed on Windows and Linux, Node 24.14.0 | `data/recovery-verification-2026-10-21/windows/recovery-report.json`; `linux/result/recovery-report.json` under the same root |
| T12 | 2026-10-21T16:24:54.612Z | The same **9 scenarios** passed on Linux, Node 22.23.4 | `data/release-finalization-1.145.0-2026-10-21/node22/result/recovery-report.json`; `node22-runtime.json` |
| T13 | 2026-10-21T16:28:37.215Z–16:31:55.679Z, extracted final A145 source | Docker **17/17 checks**, `cleanupVerified: true` | `data/release-1.145.0-final-extract/sodpub-1.145.0/data/docker-verification/sodpub-smoke-03cbf5006c9944fd90eda82601aec804/report.json` |
| T14 | 2026-10-21T17:10:20.742Z, later Unreleased RDF collection increment | Core **1,295**, targeted core **11**, functional API **15** passed; Chromium **4**, no failures/skips | `data/verification-rdf-collections-2026-10-21/verification-summary.json`, `core-regressions.log`, `targeted-core.log`, `functional-api.log`, `browser-review-summary.json` |
| T15 | 2026-10-23, later Unreleased API-data snapshot increment | Core **1,304 passed**; isolated functional run **11 reported tests**; recovery regression **9 passed** | `data/verification-data-snapshots-2026-10-23/core-complete.log`, `api-complete.log`, `recovery-regression.log`; interpretation/date in `docs/research/api-data-snapshots-verification-2026-10-23.md` |
| T16 | 2026-09-30 / 2026-10-01, Unreleased evaluation preparation after 1.143.0 | Synthetic evaluation suite **1,132 passed**; later targeted study/rating suite **22 passed** | `data/study-evaluation-full-tests.log` (header `sodpub@1.143.0`); `data/study-corpus-tests.log`; `docs/research/empirical-evaluation-verification.md`; `corpus-preparation-verification.md` |
| T17 | 2026-10-02 (DWD/Unfallatlas) / 2026-10-04 (Münster), corpus preparation with log headers `sodpub@1.143.0` | Full suites containing sampler regressions: DWD **1,152**, Unfallatlas **1,156**, Münster **1,160** passed | `data/dwd-corpus-full-tests.log`; `data/accident-corpus-full-tests.log`; `data/muenster-corpus-full-tests.log`; corresponding `docs/research/*corpus-verification.md` records |

**Version qualification:** T01–T03 log headers actually say `sodpub@1.144.2`. The release documentation records the subsequent version bump and unchanged production-input comparison for A145. They are historical candidate-lineage evidence, not tests freshly executed on today's WT or a public `v1.145.0` tag. Older report schema identifiers such as `sodpub-api-integration-test-report-1.84.0` likewise are not the application version. T16's targeted 22-test log does not itself contain a package-version header; its 1.143.0 preparation boundary comes from the adjacent dated verification document. T09's JSON contains 58 individual tests with expected status `passed` and final recorded result `passed`, not merely a planned test count.

T04 includes the workbench test already represented in T02. T15's 11 reported tests include nine snapshot scenario bodies, their counted parent and an existing personal-workbench scenario. T11/T12 repeat nine scenarios, not 27 independent cases. T13 is one retained final-source run; earlier 17-check working-source/candidate runs are described in the release records and are not an additional distinct test inventory. Historical four-workspace records precede the current five-workspace layout.

## 1. Current software version and release identity

**S:** WT declares 1.145.0 plus Unreleased changes. **T:** A145 has T01–T13 and its hash-bound finalization summary; WT has the 12 November build/type outcomes, not current full-suite acceptance. **LW:** A145 extracted-source Docker workflow T13. **IR:** No independent team reproduction found. **PA:** Public description/license only at the inspected main branch; no release assets. **U:** A published immutable source identity for WT and a source-matched final verification campaign.

The local final archive is byte-identifiable, but package version alone cannot identify the implementation discussed in a paper. Read-only ZIP inspection finds `sodpub-instance-rdf-36` in A145's `packages/core/src/instanceRdf.ts`. Current source instead defines ordinary `-37`, language-aware `-38`, shared `sodpub-shared-instance-rdf-1`, and language-aware shared `-2`. This is a concrete functional-version difference, not merely edited documentation.

Use the archive SHA, manifest and exact tested lineage when describing A145. Use the WT component digest and explicit Unreleased qualification when discussing current source. Evidence: identity tables above; `CHANGELOG.md`; `docs/releases/1.145.0.md`; `packages/core/src/instanceRdf.ts`.

## 2. Actual runtime architecture and workflow orchestration

**S:** Implemented Node/TypeScript core, Express API, React/Vite frontend, optional worker and independent monitor. **T:** Historical T02, T05, T09, T11–T15; no isolated current architecture-wide acceptance total. **LW:** T13 exercises actual built local services with synthetic CSV and PostgreSQL audit. **IR:** Not established. **PA:** Architecture described publicly; audited executable implementation not supplied by public main. **U:** Current owned-child, quiescence, admission and later deployment paths lack final-window execution evidence.

Primary paths are `packages/core/src/pipeline.ts`, `services/api/src/jobExecution.ts`, `services/api/src/routes/jobLifecycleRouter.ts`, `apps/frontend/src/main.tsx`, `apps/frontend/src/panels/InsightPanels.tsx`, and `services/monitor/`. The default path is API-owned local execution with retained review continuation. Optional Zeebe activation does not move mutation ownership to independently distributed data writers. Current computation boundaries and checkpoint/finalization modules are connected in source; their existence is not a recorded successful execution.

Versions from `package-lock.json`: Express 4.22.3, React 18.3.1, Vite 6.4.5, TypeScript 5.9.3. The declared host requirement is Node >=22; retained current builds used 24.14.0. `docs/architecture/api-data-ownership.md`, `initial-computation.md` and `semantic-computation.md` describe the supported single-owner boundary, not a tested distributed service guarantee.

## 3. BPMN, Camunda and Zeebe integration

**S:** Real subscription code and versioned BPMN models exist. **T:** No retained live broker execution of the current real adapter; XML/static/build observations only. **LW:** Contract inspection/startup observations do not establish broker deployment or task execution. **IR:** None evidenced. **PA:** Public README mentions BPMN/Camunda; adapter code/models not published at the audited main entry. **U:** End-to-end broker traces, all task activations, recovery and local/broker output equivalence.

`infra/bpmn/sodpub.bpmn` contains the broader workflow model. `infra/bpmn/sodpub-execution.bpmn` and `sodpub-execution-stages.bpmn` accompany actual retained v1 two-section and v2 eight-task adapters. `services/worker/src/index.ts` selects distinct `contract` and `zeebe` modes. `services/worker/src/zeebeExecution.ts` creates real SDK workers for both subscription sets and delegates execution to the API. It requests up to eight active jobs per v1 section and four per v2 task; API computation remains serialized.

The locked SDK is `@camunda8/sdk` **8.8.18**; `docker-compose.yml` declares `camunda/zeebe:8.5.8@sha256:12c2142139f03026ebb5c5f10a56c1c59699df23cd30134ced9d2aa43a21c4ef`. Their actual interoperability is not demonstrated. Base worker mode is `contract`; `infra/docker/compose.zeebe.yml` selects real mode. `docs/research/eight-task-zeebe-implementation-2026-10-23.md` explicitly records no live worker, deployment or activation. Generated orchestration contracts and `packages/core/src/zeebeRuntimeExecution.ts` are not successful broker traces.

## 4. CSV profiling and reviewed transformations

**S:** Implemented parsing/profiling, positional review binding and approved transformation application. **T:** Historical T01/T02/T05/T09/T13 and later T15 cover subsets; no current all-extension rerun. **LW:** T13 includes browser upload and explicit individual review on synthetic input. **IR:** No independent operator reproduction. **PA:** Synthetic examples and current implementation are local; public README is descriptive. **U:** Current intake/paging/resumption extensions, large-limit behavior and real-domain repair effectiveness.

Sources: `packages/core/src/csv.ts`, `csvDialect.ts`, `profiling.ts`, `suggestions.ts`, `improve.ts`, `reviewDecisions.ts`, `pipeline/review.ts`; frontend `ReviewEditor.tsx` and `PagedCsvReview.tsx` under `apps/frontend/src/panels/`. Parsing retains positional rows and original labels separately from unique internal keys. Approved changes are checked for valid positions, old values, conflicting targets and string-valued replacements before writing.

That supports a claim about explicit reviewed transformation mechanisms, not universal losslessness or automatic semantic correctness. CSV serialization is distinct from original byte preservation; original source bytes are separate artifacts. `docs/research/quality-methodology.md` defines descriptive indicators, not independently validated quality/FAIR effectiveness. The current intake and review-resumption implementation records under `docs/research/` explicitly defer new runtime verification.

## 5. CSVW and DCAT metadata generation

**S:** Implemented generators, reviewed metadata materialization and controlled-field authoring. **T:** T01–T03, T05, T09 and T13 for the historical subset. **LW:** T13 exercises saved metadata, validation and renewed signoffs through the production proxy. **IR:** Not evidenced. **PA:** Standards are public; this local implementation and its generated examples are not thereby a published SODPUB resource. **U:** Current multilingual/additional-representation/template/language extensions require source-matched acceptance.

`packages/core/src/metadata.ts` implements `createCsvwMetadata`, `createDcat`, and `createDcatApDe`; `metadataMaterialization.ts`, `metadataLanguages.ts`, `metadataDistributions.ts`, `services/api/src/publicationMetadata.ts`, and `apps/frontend/src/panels/PublicationMetadataEditor.tsx` connect reviewed changes. Concrete artifacts are `metadata/csvw-metadata.json`, `metadata/dcat.ttl` and `metadata/dcat-ap-de.ttl`, registered in `packages/core/src/evidenceArtifactPaths.ts`.

WT's explicit literal language policy is `sodpub-literal-language-1` with applicability method `sodpub-ontology-applicability-14`: primary CSVW uses string plus `lang`, while RDF uses language-tagged literals. `data/implementation-language-literals-2026-11-12/implementation-record.json` labels this source-implemented/unverified. Older metadata tests do not establish this extension's correctness. Metadata generation alone also does not establish conformance or publication approval.

## 6. Official DCAT-AP.de SHACL validation

**S:** Implemented fixed-profile assessment, retained inputs/reports and assessment replay. **T:** T03 **16 tests**; T13 includes successful official validation and replay inside Docker. **LW:** Historical actual local production-browser/proxy/container workflow. **IR:** No independent profile assessment reproduction by another team. **PA:** Upstream profile sources are public; SODPUB's evidence/results remain local. **U:** Current post-October changes and real GovData/portal ingest acceptance.

Source: `packages/core/src/dcatProfile.ts`, `validateDcatProfile.ts`, `services/api/src/officialMetadataValidation.ts`. Lock: `infra/shacl/dcat-ap-de-3.0.lock.json`, captured **2026-09-17T17:48:34.868Z**, profile `govdata-dcat-ap-de-3.0`, upstream `v30_de_spec`, GovData commit `cb9b73a6ff9e4bdf8605ba84d5336da7086ea844`, DCAT-AP commit `7600adb91abd4d724625de3325f856806065da73`.

The lock lists **26 files**: five shapes, one imports file, sixteen vocabularies and four notices. Engine: `rdf-validate-shacl` **0.6.5**, with N3 **2.7.12**. The import policy is bounded local context, not arbitrary recursive network loading or OWL entailment. Scope is this exact retained profile/engine/policy, not certification of every SHACL feature or every later profile.

A concrete older assessment, `data/official-dcat-demo-assessment/assessment.json`, is completed at **2026-09-18T09:05:11.483Z** but has **`conforms: false`, one violation**. Its existence must not be presented as a passing dataset. Conversely T13 records a successful configured synthetic workflow. Neither constitutes official GovData ingestion approval.

## 7. PROV-O and transformation provenance

**S:** Implemented run/activity/entity/software-agent and per-applied-change provenance. **T:** T01 contains the executed regression “PROV-O includes every applied change and ordered rule, excludes rejects and no-ops”; no isolated capability-wide count is claimed. **LW:** Historical generated package workflows T05/T10/T13. **IR:** Not evidenced. **PA:** PROV-O is public; SODPUB artifacts/evidence are locally retained. **U:** Independently audited scientific provenance and complete external custody.

`packages/core/src/provenance.ts` implements `createRunLog` and `createProvO`; `packages/core/src/pipeline/completion.ts` and evidence writers connect generation. `provenance/prov-o.ttl`, `changeset.json`, `bpmn-run-log.json` and review evidence are registered output roles. The graph records original/improved entities, `prov:used`, generation/derivation and accepted non-no-op changes with old/new values and rule information.

`createRunLog` identifies `sodpub-local-orchestrator`; a file named BPMN run log is therefore not independent evidence that a broker executed BPMN. Local timestamps/hashes and asserted or authenticated application identities do not establish trusted timestamps, signatures, independent human judgment or externally verified custody. Provenance can expose cell values and belongs in the appropriate private/public evidence scope.

## 8. Evidence package structure and artifact integrity

**S:** Implemented artifact registry, checksums, working packages, retained snapshots and later writer/finalization protocols. **T:** Historical T10, T13–T15; A145's 22 referenced evidence hashes and archive identity matched in this read-only audit. **LW:** T13 includes package refresh/download and persistence after API recreation. **IR:** Independent ZIP-reader implementation only; no separate reproducing team. **PA:** Local archives are not public release assets. **U:** Current profiles, writer checkpoints, interruption/capacity paths and whole-environment restoration.

`packages/core/src/evidenceArtifactPaths.ts`, `evidence.ts`, `pipeline.ts`, `writerCheckpoints.ts`, `pipelineFinalization.ts`, and `services/api/src/workingRevisions.ts` connect the actual mechanisms. Typical roles include original/improved CSV, CSVW/DCAT, PROV-O/changeset, validation reports, HTML/PDF and `checksums-sha256.txt`. Generated architecture/research/acceptance contracts are scaffolding unless paired with actual execution evidence.

New API jobs can use `sodpub-evidence-writers-1`: reports plus seven evidence groups; finalization retains generation/package receipts and the first ZIP separately. `docs/architecture/writer-checkpoints.md` and `pipeline-finalization.md` distinguish generation, packaging and terminal API completion. Compile-checked implementation records from **23–24 October** do not prove these later boundaries survived interruption. A checksum proves bytes against a retained reference, not correctness, authenticity, a transaction across external services or bit-identical regenerated ZIPs.

## 9. Review-bound offline CSV replay

**S:** Implemented `sodpub-reviewed-replay-1` inspector/runner/CLI and writer binding. **T:** No executed end-to-end verification found for this later replay protocol. **LW:** No retained actual package-generation/replay workflow for it. **IR:** None evidenced. **PA:** Tool and replay inputs remain local. **U:** Actual original-package creation, offline rerun, mismatch/corruption and interruption behavior.

Sources: `packages/core/src/reviewedReplay.ts`, `reviewedReplayRun.ts`, `reviewedReplayCli.ts`, `reviewDecisions.ts`, and `pipeline/writers/integrationDistribution.ts`. `runReviewedReplay` requires an exact replay-manifest hash, matching trusted software and a separate output directory. Its declared comparison covers improved CSV and reviewed suggestions; it is not replay of every metadata/report/ZIP/environment/portal state.

`docs/architecture/reviewed-csv-replay.md` and `docs/research/reviewed-replay-implementation-2026-10-24.md` explicitly defer domain execution. Retained `data/implementation-reviewed-replay-2026-10-24/build-result.json`, `core-build-final-result.json`, `typecheck-result.json` and static source records support compilation/inspection, not replay success. Earlier review/scoring tests validate related mechanisms without verifying this new replay path. A paper may describe the implementation and intended binding, but should not claim demonstrated review-bound offline reproduction.

## 10. Semantic RDF generation and offline replay

**S:** Both instance RDF generation and later semantic replay are implemented, with distinct maturity. **T:** Historical RDF/model tests in T01/T02/T09; no executed proof of the **27 October semantic replay** workflow or **12 November language extension**. **LW:** Older synthetic local RDF exports are covered; current offline RDF replay is not. **IR:** Not evidenced. **PA:** Current implementation/sidecars not published through the audited channel. **U:** Source-matched export/replay, recorded/current software policies and failure handling.

Generator paths: `packages/core/src/instanceRdf.ts`, `nestedResources.ts`, `sharedNestedResources.ts`, and `services/api/src/instanceRdf.ts`. Replay paths: `packages/core/src/semanticReplay.ts`, `services/api/src/semanticReplay.ts`, `semanticReplaySoftware.ts`; documentation `docs/architecture/semantic-rdf-replay.md`. The replay version is `sodpub-semantic-replay-1`. It takes a checked restored API-data namespace and regenerates one retained single-job RDF revision from saved CSV/CSVW, models, ontologies and relationships. The result checks exact Turtle digest/size and other bound facts; this is not a demonstrated general graph-isomorphism or whole-workspace replay service.

`data/implementation-semantic-replay-2026-10-27/full-build-final-result.json` records exit 0 at **2026-10-27T13:51:27.6267303Z**; neighboring build/check/static records and its implementation document explicitly defer execution. The older `data/semantic-replay.log` actually begins with **`sodpub@1.141.0 validate:rdf`**: it is not evidence that this newer semantic replay protocol ran. WT's RDF versions differ from A145 as specified in section 1.

## 11. Cross-dataset RDF composition

**S:** Implemented explicit local-job composition, named-graph provenance, policy checks, retained originals and portable packages. **T:** T02/T09 and later T14 support historical subsets; T14 reports **15 functional tests** and **4 browser scenarios**. **LW:** Automated actual local multi-job/API/browser fixture workflows, not an institutional cross-dataset deployment. **IR:** Not established; .NET package inspection is a different implementation check only. **PA:** Current code/bundles not publicly released. **U:** Later shared-child, ontology/computation and larger-scope changes require new acceptance.

Sources: `packages/core/src/composedRdf.ts`, `composedRdfContract.ts`, `composedRdfBundle.ts`, `services/api/src/composedRdf.ts`, `composedRdfRetention.ts`, and `apps/frontend/src/panels/ComposedRdfExport.tsx`. Version `sodpub-composed-rdf-1` bounds explicit selections to **12 datasets**, **36 lock jobs**, **100,000 statements**, **16 MiB input/output**, per `composedRdfContract.ts`. Output is retained N-Quads with source-job named graphs, not automatic remote federation or unrestricted graph reasoning.

`docs/research/composed-rdf-implementation-2026-10-21.md`, `composed-rdf-bundles-implementation-2026-10-21.md` and `data/verification-rdf-collections-2026-10-21/verification-summary.json` identify actual exercised paths. Those results do not prove all current compositions, the supported maxima, source-world identity correctness or public hosting of aggregate graphs as a separate dataset resource.

## 12. CKAN and piveau publication workflows

**S:** Actual connector calls, previews, approval gates, retained queue/history, target bindings and managed CSV/Turtle hosting exist. **T:** Historical T02/T06/T07 and local piveau queue fixture checks; live CKAN/piveau acceptance is not evidenced. **LW:** Actual HTTP exchanges with local connector fixtures, not a real portal installation. **IR:** No external portal operator reproduction. **PA:** Connectors described publicly, no audited public deployment/source release. **U:** Named targets, predecessor handoff, hosting/status extensions and provider acceptance.

`services/api/src/ckan.ts` and `piveau.ts` implement the remote workflows. `localOperationActions.ts`, `localOperations.ts`, `signoff.ts`, `portalTargets.ts` and `portalRecordState.ts` connect source/target revisions, reviewer gates and retained intent/outcome. Frontend entry points include `CkanPublication.tsx`, `PiveauPublication.tsx` and `PortalRecordTargets.tsx` under `apps/frontend/src/panels/`.

T07's report contains a **mock summary** of CKAN action/RDF/S3 requests; it must not be called a live connector interoperability deployment. `docs/research/ckan-metadata-verification.md` explicitly identifies its **29 September** check as local HTTP fixtures, not real CKAN migration/publication. The 21 October release record similarly identifies the queued piveau transfer as a local Hub Repo fixture.

Current `publicDistribution.ts`, `publicRdfDistribution.ts` and `publicDistributionObservation.ts` in `services/api/src/` distinguish original upload outcome, retained historical public-byte evidence and a manually requested current fetch. `data/implementation-public-distribution-observation-2026-11-12/implementation-record.json` records source implementation and build/type success but **no endpoint/provider/browser execution**. Metadata transfer does not prove public CSV/RDF availability, search indexing or sustained availability.

## 13. Docker installation and reproducibility

**S:** Dockerfiles, base/optional Compose profiles and extensive preservation/start/replacement code exist. **T:** A145 final extracted source has T13 **17/17 checks**; later source does not have a full container rerun. **LW:** Yes for that historical synthetic local production stack, API recreation and PostgreSQL outage/recovery. **IR:** Same-environment extracted-source rebuilding only, not another team. **PA:** No current source/image archive/public registry release established. **U:** WT installation/replacement/recovery, actual image preservation and platform/resource limits.

Concrete installation paths: `docker-compose.yml`, `apps/frontend/Dockerfile`, `services/api/Dockerfile`, `services/worker/Dockerfile`, `services/monitor/Dockerfile`, `infra/docker/compose.audit.yml`, and `infra/docker/compose.zeebe.yml`. Node base is **24.14.0-bookworm-slim** pinned to `sha256:d8e448a56fc63242f70026718378bd4b00f8c82e78d20eefb199224a4d8e33d8`; frontend runtime Nginx is pinned to `sha256:daa17b944bac2b578e962da4c61ad72a59233b3c63abea17113acaf4e6b9aea4`. Optional Compose images include PostgreSQL 16-alpine, Neo4j 5-community and Zeebe 8.5.8; these declarations are not interoperability test results.

T13's actual checks include browser review, missing-profile refusal/setup, successful official assessment/replay, signoff renewal, ZIP download, API recreation and PostgreSQL outage/recovery. Its report explicitly excludes live Zeebe, CKAN, piveau, Neo4j and object storage. T12 uses Linux production dependencies copied from a Node 24 image with Node 22.23.4; it does not prove a fresh Node 22 dependency installation. Source/lock/image pins improve identification, but do not alone establish bit-identical cross-platform builds or independently reproduced operation.

## 14. OpenAPI and resource accessibility

**S:** Generated OpenAPI and source routes for JSON/Swagger exist. **T:** Historical API/static/browser checks are available; the current specification is generated/compile-checked, not a fresh 220-operation acceptance run. **LW:** Older local API workflows; 12 November health/auth/frontend availability only. **IR:** No independent API-consumer reproduction. **PA:** Public API documentation is descriptive; no functioning public SODPUB API/service endpoint was established. **U:** Complete current route semantics, access behavior and externally reusable deployment.

`docs/api/openapi.json` is **OpenAPI 3.1.0**, `info.version: 1.145.0`, **209 paths / 220 HTTP operations** by read-only JSON inspection. Its server is `http://localhost:8080`; security schemes are `bearerAuth` and `workerBearer`. `services/api/src/routes/docsRouter.ts` serves `/api/docs/openapi.json` and `/api/docs/swagger`; `packages/core/src/persistence.ts` and `openApiDocumentation.ts` supply the catalog/schema connections.

`services/api/src/exportOpenApiSpec.ts` and retained `data/implementation-public-distribution-observation-2026-11-12/openapi-observation.json` support generation. That does not demonstrate a publicly reachable endpoint or successful authorization/semantics for every operation. `data/implementation-public-distribution-observation-2026-11-12/development-readiness.json` records three HTTP 200 responses at **2026-11-12T20:09:37.2487061Z** for health, auth configuration and frontend. They are historical availability checks, not current December uptime or a complete dataset workflow.

## 15. Existing technical verification results

**S:** Test/harness and verification-collector code exists. **T:** Exact executed results are T01–T17, with overlapping scopes and version qualifications. **LW:** Actual historical local stack workflows are supported by T13; fixtures and controlled failure boundaries remain explicit. **IR:** No independent lab/operator reproduction. **PA:** Most detailed `data/` evidence is local and excluded from public source packaging. **U:** The November campaign and actual remote CI execution.

The collector is implemented in `scripts/verifyRelease.mjs`, exposed through `npm run research -- system:verify-release` and documented in `docs/architecture/npm-commands.md#release-verification-window`. It expects a fresh `data/release-verification/<timestamp>-<id>/` containing `intent.json`, command-specific `steps/`, source snapshot/build identities and a terminal `result.json`. A prepared collector or test catalog is not an executed campaign.

`.github/workflows/ci.yml` and `release.yml` define workflows, including Node 22.x checks and retained artifacts. The public repository API reported **zero Actions runs** on the audit date. Local parsing/building of workflow files and the Node 22 recovery record do not establish remote CI success.

There is no scientifically meaningful grand total obtained by adding T01–T17. Full suites subsume targeted tests, repeated runs reuse scenarios, parent tests enter some counts, and new WT features postdate the last broad functional run.

### Was the 23–30 November 2026 verification window completed?

**Determination: no completion is evidenced; do not report the scheduled window as completed.**

- `README.md` still lists release verification and scientific comparison as the two remaining completion blocks. `docs/architecture/npm-commands.md` still says the collector has not been run for Unreleased changes.
- The prescribed `data/release-verification/` root is absent. The older `data/release-verification-1.145.0-2026-10-21/` is a different historical run, not the November campaign.
- A read-only timestamp inventory inspected `data/`, `services/api/data/`, and the frontend test-results/report locations, excluding dependencies/browser installations/build directories and links. It encountered **11,042 JSON files**, parsed **11,007**, and did not parse **35**. No inspected root execution/observation timestamp or Playwright `stats.startTime` fell between **2026-11-23 and 2026-12-06**. The latest inspected dated record was the **12 November** documentation/source reconciliation, not a test result.
- Latest WT implementation records for language literals and public distribution observations explicitly state that functional/API/browser/provider/replay acceptance is deferred. Build/type exit 0 and three readiness requests do not fill that gap.

The timestamp scan is supporting evidence, not exhaustive proof about every arbitrary log or unprovided external environment. A genuine separately performed campaign could change the determination if its source-matched command outcomes, terminal report and actual harness evidence are supplied. None was found in the audited locations.

## 16. Prepared empirical evaluation and available real datasets

**S:** Evaluation allocation/freeze/analysis/rating preparation and offline corpus samplers exist. **T:** Synthetic preparation tests T16 and sampler regression suites T17; they are not study observations. **LW:** Real publisher data was acquired and prepared locally; no retained real-data SODPUB effectiveness study. **IR:** Blank/unprovided independent references, no independent participant reproduction. **PA:** Upstream datasets have recorded public publisher locations; prepared snapshots are local repository files and are not on the inspected public main. **U:** Final corpus/reference judgments, tool-survey criteria/method and actual evaluation.

Preparation paths include `docs/research/empirical-evaluation.md`, `evaluation-protocol.md`, `mapping-evaluation.md`, `corpus-plan.md`, `assessment-guide.md`, `study-manifest.template.json`, `study-run.template.json`, `study-analysis-plan.template.md`, and `study-instruments.template.md`. Executed synthetic preparation is documented in `docs/research/empirical-evaluation-verification.md` and `corpus-preparation-verification.md`; their counts are in T16.

Three real-data candidates are actually present. Selection manifests record deterministic 20-row samples, no injected defects and `independentReferences: null`. This audit recomputed the sample-file hashes and confirmed each against its selection manifest; source-row counts below are the recorded selection counts, not a new experiment.

| Candidate / retained acquisition | Recorded source / eligible / selected rows | Included domain fields | Exact sample path and SHA-256 | Recorded data-license scope |
|---|---|---|---|---|
| K2 Münster, acquisition 2026-10-02; preparation verified 2026-10-04 | 627 / 627 / 20 | Four domain fields plus study ID | `examples/datasets/evaluation-candidates/K2-muenster-kommunalwahlbezirke-2024.csv`; `cffb30ddc16b0a05d591fe6b408309fd23bf1a69e23e3f5bdef739fa83fe587a` | Recorded resource attribution: Stadt Münster, Datenlizenz Deutschland – Namensnennung 2.0 |
| K4 DWD station 00011, 2024 wind observations, acquisition/preparation 2026-10-02 | 12,663 / 366 / 20 | Five domain fields plus study ID | `examples/datasets/evaluation-candidates/K4-dwd-wind-2024.csv`; `8039a37cb6ba5e3adb5d257e1666bdcd1c9f91672507498f2206ddb6b68cd992` | Recorded DWD attribution and CC BY 4.0 conditions |
| K5 Unfallatlas Sachsen 2024, acquisition/preparation verification 2026-10-02 | 268,519 / 12,847 / 20 | Six domain fields plus study ID | `examples/datasets/evaluation-candidates/K5-unfallatlas-sachsen-2024.csv`; `9a84944e244cde81f7a2430f7aaa0b66b64d71081752427f7a7af25970480926` | Recorded Statistische Ämter attribution, Datenlizenz Deutschland – Namensnennung 2.0 |

Exact receipts, source URLs, licenses, filters, hashes, transformations and software observations are in `docs/research/corpus/K2-muenster-2024.{md,intake.json,selection.json}`, `K4-dwd-2024.{md,intake.json,selection.json}`, and `K5-unfallatlas-2024.{md,intake.json,selection.json}`. The braces abbreviate the three actual files for each stem. Private originals/prepared outputs/repeat-preparation outputs/blank ratings are under `data/corpus-candidates/K2-muenster-2026-10-02/`, `K4-dwd-2026-10-02/`, and `K5-accidents-2026-10-02/`. The samplers are `scripts/prepareMuensterCorpus.mjs`, `prepareDwdCorpus.mjs`, and `prepareAccidentCorpus.mjs`.

All three selection records retain Node **24.14.0** and dependency-lock SHA-256 `0546f42039810c8ffc7e6a6853983ec62a4c504f80d44c5f47324fd6cffe25e5`. They are candidates, not a finished benchmark or representative sample. `examples/datasets/accidents-sample.csv` is a separate synthetic development example. No observed participant outcomes, validated repair precision/recall, superiority ranking or real-portal effectiveness can be inferred from these assets.

The default `services/api/data/` contains two ordinary job manifests for `accidents-sample.csv`: `services/api/data/b1432a7f-0bdf-458e-b209-3dc36af470c2/manifest.json` has recorded status `running` and `updatedAt: 2026-06-09T13:22:31.409Z`; `services/api/data/b49941c8-4c7c-48d3-89ba-0cdad56e3997/manifest.json` also records `running`, last updated `2026-09-17T10:06:03.549Z`. Those stale status records neither prove a process is running now nor document a completed real-data operator workflow. This audit did not contact or repair that installation.

## 17. Public release, licensing and archival readiness

**S:** Apache licensing, citation metadata, local release collector and CI/release definitions exist. **T:** A145 archive/readers/checksums are supported by retained finalization evidence; this audit confirmed their recorded hashes. **LW:** Local packaging and extracted-source operation T13; no public deposit execution. **IR:** No independently reproduced public release. **PA:** Repository README/LICENSE are public; release list empty, no audited executable source archive or verified DOI. **U:** Publish the correct source/evidence, establish durable versioned access and align citation/notice metadata.

`LICENSE` contains Apache License 2.0. All six package manifests and `CITATION.cff` declare Apache-2.0. `NOTICE` preserves branding/name/logo exclusions and third-party notices, but still names source version **1.143.0**; that stale wording should be reconciled before a new public resource release. This audit makes no new license grant or legal-compliance certification. Upstream validation assets and the three datasets retain separate notices/licenses; the program license does not replace them.

Public GitHub observations on **2026-12-06**: repository `SODIC-research/SODPUB` is public, default branch `main`; its latest reported push is **2026-06-15T20:58:48Z**. Public main commit **`401d9cdfac529f6df8689c9ef64f1222ec7be70e`** is dated **2026-06-15T20:58:47Z**. Its root listing contains only `README.md` and `LICENSE`, and the Releases endpoint returns an empty list. These establish public descriptive/licensing material, not publication of the local 1.145.0 archive or current services.

`scripts/createSourceRelease.mjs`, `scripts/checkRelease.mjs`, `.github/workflows/release.yml`, and local release summaries provide preparation infrastructure. No successful public release creation, archive upload, DOI registration or archival deposit is evidenced by those definitions. `CITATION.cff` supplies no DOI and explicitly separates local finalization from public publication. No verified durable archive identifier for the audited implementation was supplied; unlisted deposits are outside the evidence established here.

## 18. Unresolved limitations and verification gaps

**S:** Broad mechanisms exist within documented bounds; future directions are not counted as current delivered functionality. **T:** Historical, scope-specific technical results exist; complete WT acceptance is missing. **LW:** Historical automated local workflows exist; ordinary completed real-data portal deployment is not established. **IR:** No independent reproducer evidence. **PA:** Public software/service/evidence access for the audited implementation remains insufficiently evidenced. **U:** The outstanding items below remain unresolved for the corresponding paper claims.

The principal gaps are:

- **Version/publication binding:** release the actual intended source with a durable identity and distinguish it from A145. The public announcement, local ZIP, current build records and mutable working tree are not interchangeable resource identifiers.
- **Current technical acceptance:** retain source-matched executed functional/API/browser/Node/Docker/recovery results for WT. Historical A145 and October targeted tests cannot establish the correctness of later ownership/computation/profile/capacity/ontology/replay/publication changes.
- **BPMN execution evidence:** if claiming demonstrated Camunda orchestration, retain real deployment/version/task activation/correlation/review-barrier/recovery/output evidence, rather than contracts or local run logs.
- **Provider interoperability:** if claiming real portal use, retain a controlled CKAN/piveau deployment's exact software versions, request/outcome/readback and public resource observations. Local HTTP mocks establish connector behavior against those fixtures only.
- **Reproduction and preservation:** demonstrate the relevant workflow on separately prepared preserved inputs/software/environment, preferably by an independent team. A lockfile, a matching ZIP or a cross-platform recovery rerun does not establish complete environmental preservation or independent usability.
- **Scientific outcome claims:** independent references, a frozen comparison method and observed outcomes are still needed for claims about repair effectiveness, FAIR maturity, user benefit or superiority over other tools. Prepared study templates and real-data samples are not results.
- **Operational scope:** distributed writers, generic broker incident repair/migration, unrestricted ontology reasoning/federation, exhaustive power-loss behavior, tested maximum capacities, sustained service availability and broad cross-browser/accessibility/load certification are not demonstrated.
- **Evidence access:** most run evidence lives under ignored/private `data/`; paper readers cannot inspect it from the advertised public main. Any shared evidence needs an intentional privacy/license review, especially because provenance and installation snapshots can include original values or private configuration.

These findings do not establish that the implemented features fail. They identify which claims are supported, which are implementation-only, and which remain unproven. The appropriate paper narrative should separate resource design, historical technical demonstrations and future/unfinished validation.

## Claim-evidence matrix

“Qualified” below means that the paper must preserve the identity/date/scope qualifications above. The implementation-oriented entries remain conditional on making the corresponding resource genuinely accessible to readers. This is an evidence suitability judgment, not a prediction of conference acceptance.

| Claim | Implementation status | Verification status | Evidence | Limitations | Suitable for ESWC paper |
|---|---|---|---|---|---|
| A local 1.145.0 source archive is identifiable | Implemented and retained A145 | Archive/manifest and 22 referenced evidence hashes matched; historical extracted-source operation | `data/releases/1.145.0/{source-manifest.json,verification-summary.json,sodpub-1.145.0-source.zip}`; T13 | Local snapshot; no usable local commit; differs from WT | Qualified identity claim |
| The current resource is the same tested 1.145.0 code | WT retains the version string but has Unreleased changes | Contradicted by source comparison: 259 archived files differ | `.sodpub-build/*.json`; `CHANGELOG.md`; A145 manifest | Version string alone is ambiguous | No |
| SODPUB implements an API-owned reviewed workflow | Connected core/API/frontend/worker/monitor source | Historical API/browser/Docker execution; latest WT build/type success | `pipeline.ts`; `jobExecution.ts`; T02/T05/T09/T13; November build outcomes | Single-owner boundary; current runtime unverified | Qualified design and historical demonstration |
| Real Camunda/Zeebe orchestration has been demonstrated | Real v1/v2 subscription code exists | No retained live deployment/activation trace | `services/worker/src/zeebeExecution.ts`; `infra/bpmn/`; 2026-10-23 implementation record | SDK 8.8.18 / broker declaration 8.5.8 not verified together | Implementation claim only |
| CSV profiling and explicit reviewed transformations are implemented | Implemented positional/string-preserving mechanisms | Historical suites and actual synthetic local review | `csv.ts`; `profiling.ts`; `improve.ts`; T01/T02/T09/T13 | No general losslessness or real-data effectiveness proof | Qualified |
| SODPUB generates CSVW and DCAT metadata | Implemented generators and materialization | Historical metadata/profile/browser checks | `metadata.ts`; `metadataMaterialization.ts`; T01–T03/T13 | Current language/template/distribution extensions not accepted | Qualified, version scoped |
| SODPUB assesses a locked official DCAT-AP.de 3.0 profile | Implemented fixed lock/engine/import policy | 16 official-profile tests; historical Docker assessment/replay | `dcatProfile.ts`; `infra/shacl/dcat-ap-de-3.0.lock.json`; T03/T13 | Fixed snapshot; not GovData approval; one older demo is nonconforming | Qualified |
| Applied transformations have PROV-O traceability | Implemented activity/entity/change graph and ledger | Executed provenance regression within 1,291-test suite | `provenance.ts`; `core-corrected.log`; output role registry | Local assertions/hashes; no independent custody or human-validity guarantee | Qualified |
| Evidence packages have checked artifact integrity | Implemented registry/checksums/archives; later checkpoints in source | Historical package/archive and download checks | `evidenceArtifactPaths.ts`; T10/T13/T15; finalization evidence | New writer/finalization behavior not runtime accepted; integrity is not correctness | Qualified |
| Review-bound offline CSV replay has been successfully reproduced | Inspector/runner/CLI implemented | No executed protocol workflow found | `reviewedReplay*.ts`; 2026-10-24 implementation directory/document | Build/static evidence only; comparison scope is selected outputs | No successful-replay claim; implementation description only |
| Semantic RDF generation works for tested historical models | Implemented generators and retained exports | Historical core/model/API/browser evidence | `instanceRdf.ts`; `services/api/src/instanceRdf.ts`; T01/T02/T09 | A145 RDF method 36; WT methods 37/38/shared variants unverified as a whole | Qualified historical claim |
| Current offline semantic RDF replay is verified | `sodpub-semantic-replay-1` implemented | Build/check only; no actual replay result | `services/api/src/semanticReplay.ts`; 2026-10-27 implementation evidence | Older `semantic-replay.log` runs a different command | No successful-replay claim |
| Explicit cross-dataset composition has local technical evidence | Implemented bounded N-Quads composition/retention/packages | Historical multi-job/API/browser checks and alternate ZIP reader | `composedRdf*.ts`; T02/T09/T14; T10 | Bounded local graphs, no remote federation or independent team reproduction | Qualified |
| CKAN and piveau interoperability is production verified | Connector mechanisms implemented | Local HTTP fixtures; no real portal acceptance found | `services/api/src/{ckan,piveau}.ts`; T02/T06/T07 | Mock endpoints and declared provider APIs are not live deployments | Fixture claim only |
| The current public-file observation feature is operationally verified | Implemented on 2026-11-12 | Build/type and ordinary readiness only | `publicDistributionObservation.ts`; corresponding implementation record | New endpoint/provider/browser paths not executed | Implementation description only |
| Docker supports a demonstrated local installation workflow | Docker/Compose implemented | Final extracted A145 source passed 17 checks | T13 report; Dockerfiles; `docker-compose.yml` | Historical synthetic workflow; no complete WT rerun or bit-identical build guarantee | Qualified |
| A reusable OpenAPI surface is documented | OpenAPI 3.1.0, 209 paths / 220 operations | Generated spec and historical API checks | `docs/api/openapi.json`; `routes/docsRouter.ts`; T05 | No public service established; not all current operations tested | Qualified documentation claim |
| The November 23–30 verification campaign completed | Collector prepared | No completion evidence; prescribed run root absent | `scripts/verifyRelease.mjs`; `docs/architecture/npm-commands.md`; retained-date inventory | No terminal run/outcomes for that window supplied | No |
| Evaluation infrastructure and three real-data candidates are available locally | Study tooling, templates and three deterministic samples exist | Synthetic tooling/sampler tests; sample hashes matched | T16/T17; `examples/datasets/evaluation-candidates/`; `docs/research/corpus/` | Null independent references; no observed study or rankings | Qualified preparation claim |
| SODPUB's empirical effectiveness/superiority is established | Evaluation preparation only | No independent judgments/observed comparison outcomes | `empirical-evaluation.md`; selection manifests; templates | Prepared or generated results are not empirical observations | No |
| The audited source/services are publicly released and archived | Local release infrastructure; public README/LICENSE | Public main has two files; no releases or Actions runs; no verified DOI | Public GitHub endpoints; `CITATION.cff`; local release summary | Announcement is not executable public resource access | No; public resource publication is outstanding |
| SODPUB is independently reproducible by another team | Preservation/replay mechanisms exist in source | No independent reproducer evidence found | Technical records and scoped limits throughout this audit | Local reruns/other runtimes/.NET ZIP inspection are different evidence categories | No demonstrated independent-reproduction claim |
