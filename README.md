# SODPUB — Semantic Open Data Publishing and Improvement Framework

**Version 1.145.0 · 2026-10-21 · research prototype**

**Working tree:** later [named local RDFS hierarchies](docs/architecture/ontology-hierarchies.md), [RDF scope and revision-collection extensions](docs/research/rdf-composition-expansion-verification-2026-10-21.md), [multi-anchor RDF collections](docs/architecture/rdf-multi-anchor-collections.md), [retained RDF collection lifecycle](docs/architecture/retained-rdf-collections.md), [offline installation data snapshots](docs/architecture/api-data-snapshots.md), [workbench layout improvements](docs/research/workbench-layout-verification-2026-10-22.md), the [cross-dataset workflow and saved-work overview](docs/architecture/cross-dataset-workflow-overview.md) and [coordinated local development](docs/operations/local-development.md#coordinated-development-start-and-stop) are Unreleased changes, separate from the finalized 1.145.0 archive.

SODPUB develops a BPMN-oriented workflow for improving CSV-based Open Government Data, enriching semantic metadata and preserving auditable transformation evidence. This root README is the project's authoritative entry point for both local use and GitHub. Version 1.145.0 is finalized locally after functional, Chromium, container and controlled-recovery verification. Public GitHub publication, production deployment and research effectiveness remain separate milestones.

The executable workflow uses the API's persistent computational queue. The Unreleased [eight-task Zeebe adapter](docs/architecture/eight-task-zeebe.md) connects individually activated core steps around retained review and initial packaging, while preserving old two-section bindings. Computation remains API-owned. Runtime/recovery, original-model/output equivalence, distributed ownership and live integration verification remain open. The [initial execution overview](docs/architecture/initial-execution-monitoring.md) adds owner-cached job monitoring across datasets. See the [changelog](CHANGELOG.md), [release notes](docs/releases/1.145.0.md) and [implementation status](docs/implementation-status.md).

Version 1.145.0 brings the accumulated semantic-modeling, resumable-workbench and retained-workflow changes into the next source release. Local functional verification and browser checks now cover additional real queue, composition, personal-checkpoint and asynchronous-review paths. See the [dated release verification](docs/research/release-verification-1.145.0-2026-10-21.md) for exact coverage and remaining boundaries.

The final 1.145.0 source package includes all nine controlled API interruption/recovery tests, their fixture and CI/release evidence retention. Windows/Linux checks cover preserved decisions, guarded restart/retry and ownership/control behavior. See the [recovery verification](docs/research/execution-recovery-verification-2026-10-21.md) and [finalization record](docs/research/release-finalization-1.145.0-2026-10-21.md).

## Try it with Docker

Start Docker Desktop/Engine in Linux-container mode and run these commands from this directory:

```sh
docker compose build api frontend
docker compose run --rm --no-deps profile-init
docker compose up -d --wait api frontend
docker compose ps
```

Open **http://localhost:5173**. The API health/version endpoint is **http://localhost:8080/health**. No host Node installation or copied `.env` is needed. The profile setup installs and verifies the locked official validation assets; CSV review works without them, but official metadata approval remains blocked. The frontend and API are bound to this computer's loopback interface with authentication disabled for local use.

For separate reviewer accounts and server-assigned roles, provision the account store and enable the [optional personal-authentication overlay](docs/architecture/personal-reviewer-identities.md). The frontend then asks for a personal key. Release checks cover distinct-account checkpoint isolation and concurrent saves; credential lifecycle, reviewer-account UI and broader recovery checks remain separate.

Version 1.145.0 enforces [one API owner per data directory](docs/architecture/api-data-ownership.md). Stop older API instances before upgrading. Tests verify refusal of a second owner and acquisition after a clean stop. A forced stop/crash can leave a retained claim requiring explicit offline inspection/recovery; keep the data volume and inspect the claim rather than deleting jobs. Controlled process-termination checks now verify explicit offline recovery, preserved decisions and checked continuation. Power-loss and additional interruption paths remain open; see the [recovery verification](docs/research/execution-recovery-verification-2026-10-21.md).

The setup now installs eight retained EU vocabulary graphs from the source tree and downloads the other eighteen locked assets with checksum verification. This avoids the changing EU endpoint that broke setup on 2026-10-05 without changing the validation profile. Internet access is still required for a fresh installation; a complete retained snapshot also supports [explicit offline import](docs/architecture/docker-local-workflow.md#import-a-retained-profile-snapshot). See the [profile distribution record](docs/research/profile-distribution-2026-10-06.md).

Try `examples/datasets/accidents-sample.csv`: upload it, inspect the suggestions, explicitly accept/reject them, submit the review and download the evidence ZIP. For official metadata validation, complete and review the publication metadata first; the sample does not assign a data license automatically. Open **Service-Status** in the action sidebar to inspect service availability, errors and confirmed incidents; close it beside **Jetzt prüfen / Check now**. Background monitoring continues while the API runs, even when the dashboard is closed.

The workbench shows the selected CSV, job ID and processing state prominently. On desktop, the left action sidebar stays visible while scrolling; on narrow screens it returns to normal document flow. **Zugang / Access** is a small expandable strip after sign-in and keeps required sign-in controls visible. The checkpoint and JSON download actions use the shared button styles. See the [bounded browser verification](docs/research/workbench-layout-verification-2026-10-22.md).

Open **Gesicherte Arbeit / Saved work** beside Service-Status to find server checkpoints across the loaded dataset list. Search titles, CSV filenames or job IDs, inspect bounded pages and open the corresponding editor. Dataset switching respects unfinished-input guards; opening an editor does not restore fields or approve a change. See the [workflow and limits](docs/architecture/cross-dataset-workbench-resumption.md).

The workbench can download [portable historical RDF composition packages](docs/architecture/composed-rdf-bundles.md). Open **RDF-Paket lokal prüfen / Inspect RDF package locally** in the header to inspect a downloaded package without selecting a job or uploading it. A read-only offline CLI is available after compilation. Release checks cover real queued retention, checked browser downloads/local inspection, CLI failures and independent ZIP reading.

Stop without deleting jobs or validation assets:

```sh
docker compose down
```

Named volumes preserve jobs, metadata, monitoring history and validation assets. Keep the same Compose project name when upgrading or moving the source directory; otherwise Compose uses separate volumes. Adding `--volumes` deletes persisted data. See the [Docker guide](docs/architecture/docker-local-workflow.md) for port changes, optional PostgreSQL audit, startup troubleshooting and the scope of optional services.

The publication metadata editor includes theme and license dropdowns. Select themes by name; existing full EU theme URLs are handled correctly when regenerating RDF. Save and rerun validation to replace earlier findings.

**piveau is now an additional metadata publication target alongside CKAN.** Configure its Hub Repo address, API key and existing catalogue, then use the workbench preview and explicit publication action. The CSV must already be hosted at its distribution URL; this connector does not upload files to Hub Store. See the [piveau configuration and workflow](docs/architecture/piveau-publication-connector.md).

- **piveau metadata comparison:** The manual portal check now compares saved titles, descriptions, licences and distribution URLs with retrievable portal RDF, preserving language and datatype distinctions. It reports field differences; distribution counts and property associations are also compared, while full graph equality remains unverified. Expandable distribution details and explicit local-only/portal-only labels make differences easier to inspect.
- **piveau service monitoring:** The service dashboard includes a read-only catalogue HEAD probe, configuration diagnostics and existing incident history. A healthy response does not verify write permissions, indexing or dataset contents.
- **piveau portal check:** Manually check whether dataset metadata can be retrieved from the currently configured catalogue. Distinguishes missing datasets/catalogues, access denial, invalid responses and connectivity errors. Search indexing, CSV availability and equality with local metadata remain unverified.
- **piveau publication history:** The workbench displays the latest 50 retained transfer attempts, including HTTP outcomes, target catalogue and approved revision. Repeated transfers with HTTP 304 are shown as unchanged metadata. Missing evidence and uncertain transfers remain visible; HTTP acceptance does not confirm indexing or current portal state.

The optional MinIO fixture now builds locally from checksum-verified official GitHub release files because its old registry image is no longer publicly retrievable. See the [all-services startup instructions](docs/architecture/docker-local-workflow.md#start-all-optional-services). This fix is included in the locally prepared **1.144.0** source version; the previously prepared 1.143.0 ZIP predates it.

## Current implementation

| Area | Local prototype status | Remaining boundary |
|---|---|---|
| CSV workflow | Upload, profiling, improvement proposals, reviewed output and evidence ZIP execute through the local API orchestrator | Prepared source version 1.145.0; public publication is a separate step |
| CSV dialect selection | German/English upload selector supports automatic detection, semicolon, comma, tab and pipe. Persist the selected dialect through review and output, retain a provenance record and use CSVW dialect metadata when reopening semantic mappings. | Automatic detection remains heuristic. |
| CSV integrity | Duplicate/empty column labels retain separate values; composed proposals avoid overwriting accepted changes; malformed widths and invalid UTF-8 fail explicitly | Delimiter and datatype inference remain heuristic; original files are preserved |
| Individual review | Accept/reject per proposal, edited targets with reasons, explicit submission, saved decision history and authenticated download | CSV review, metadata and curated mapping support tab-local recovery; nine workbench forms now support explicit account/shared server checkpoints, source/version conflicts and manual/file restoration. Cross-dataset choices require fresh paired context; runtime checks and distributed coordination remain open |
| Column-to-vocabulary mapping | Versioned label rules, datatype/value checks, ten curated properties, explicit per-column review, CSVW export and decision history | Local ontology inspection, reviewed single/composite-key row models, imported literal assignments and same-dataset relationships with local RDF export are implemented separately; broader entity modeling and independent evaluation remain open |
| Quality indicators | Versioned `sodpub-quality-2` descriptive method, eight observed metadata checks and separate data-only indicators | Scores are not validated measures of domain quality, FAIR maturity or standards conformance; old scoring versions cannot be pooled with the corrected method |
| BPMN / Camunda / Zeebe | Optional version-2 adapter invokes eight actual API-owned tasks around retained review; version 1 retains two sections | Broker/runtime/recovery tests, independent traces, distributed ownership and original-model/output equivalence remain open |
| CSVW / DCAT / SHACL | Metadata drafts, RDF parsing and real SHACL execution of the versioned SODPUB DCAT core profile, with recorded shapes and input hashes | Full CSVW/DCAT-AP.de conformance and domain correctness remain outside this limited profile |
| Official DCAT-AP.de assessment | Job metadata editor/API and CLI run the locked GovData 3.0 SHACL files with 16 direct vocabulary imports; structured contact/period fields, recorded findings and replayable snapshots | Approval requires a current successful result and steward review; no hosted-validator equivalence, complete normative conformance or GovData ingestion approval is claimed |
| Unreleased: instance RDF SHACL profiles | Explicit local profiles, selected retained export assessment, exact original inputs, bounded computation worker, checked findings/downloads and current-software replay | New behavior remains unexecuted; profile-specific findings are separate from current model/metadata/publication approval. See [scope](docs/architecture/instance-shacl.md) |
| Publication signoffs | Role decisions bind to validated metadata and, in optional personal mode, server-authenticated accounts/roles; distinct required-role reviewers can be enforced; history is retained | Account assignment trusts the local operator; shared-token names remain assertions. Personal-mode runtime checks, external identities and multi-process coordination remain open |
| Local Docker runtime | Digest-pinned builds, built frontend/API, explicit validation-profile setup, persistent volumes and optional PostgreSQL audit; 17 real-container checks passed for version 1.145.0, including ordinary API recreation, explicit audit delivery and database outage/recovery | Public publication and independent reproduction remain separate; the complete target deployment remains unverified |
| Service dashboard | Dataset-independent probes, API background sampling, persistent bounded history, confirmed local incidents and automatic recovery; stale results and storage failures remain visible | This dashboard requires the API; the Unreleased independent observer below covers separately configured endpoints. Complete log archival, external notifications and broader worker verification remain separate work |
| RDF / graph / portal integrations | Complete applied-change RDF provenance with ordered rules, optional adapters, previews and mock-based harnesses | Live persistence and portal publication require separately configured and verified integrations |
| Research evaluation | Proposed protocol, seeded balanced allocation, independent reference-based repair scoring and observation templates | Actual assessor judgments, participant data, comparative effectiveness and dissertation conclusions remain to be established |

Quality indicators are versioned descriptive heuristics. Generated metadata can raise an overall indicator even if all data-change proposals are rejected; report data-only indicators and individual dimensions separately. A completed SHACL assessment is not a claim of full normative conformance or portal ingestion approval. No participant study or empirical effectiveness result is claimed.

Local verification for 1.143.0 passed 1,149 application tests, 26 API checks, 11 browser tests and 17 container checks. See the [dated release record](docs/releases/1.143.0.md) for evidence and scope.

The later working tree passed 1,174 Core/script tests and 17 Docker checks on 2026-10-05 using a verified retained profile snapshot. The fresh-download attempt failed on upstream drift; see the [current Docker verification](docs/research/docker-verification-2026-10-05.md). These results do not update the historical release archive.

After bundling the eight EU graphs, 1,175 Core/script tests passed. On 2026-10-06 all 17 Docker checks passed with fresh volumes and the regular setup, without a host profile snapshot; see the [profile distribution verification](docs/research/profile-distribution-2026-10-06.md).

## Development and verification

For development, install Node.js 22 or later and npm, then:

```sh
npm ci
npm run build
npm run profile:fetch
npm run dev
```

The API defaults to port 8080 and the development frontend to 5173. Stop the Docker services first if they occupy those ports. The root `.env.example` documents optional integrations; do not enable placeholder credentials for services you have not configured. For the default local workflow, no `.env` is required.

The Unreleased development starter coordinates API reload and shutdown with ownership release. Enter **`q` + Enter** in its terminal to stop both services cleanly, or **`r` + Enter** to reload the API. API source changes and explicitly compiled core outputs trigger the same guarded reload; core source edits still require `npm run build -w @sodpub/core`. An unconfirmed stop or failed startup ends the session with an error and keeps any retained ownership for inspection. See [development operation and limits](docs/operations/local-development.md#coordinated-development-start-and-stop).

For preserving the installation's jobs and private workbench state before maintenance, use the [offline API data snapshot and restoration guide](docs/architecture/api-data-snapshots.md). It checks the complete selected data directory and restores only into a new directory; configuration outside that directory, external services and executable environments need separate preservation.

The root `package.json` exposes the everyday development, verification and release commands. Specialized `pilot:*` and `system:*` tasks use one research entry point:

```sh
npm run research
npm run research -- pilot:study-ready --dry-run
npm run research -- pilot:study-ready
```

The first command lists tasks; `--dry-run` shows the complete sequence without executing it. Existing task names and output paths are retained in `scripts/research-tasks.json`. Build before running individual report tasks. See the [npm command guide](docs/architecture/npm-commands.md) for the main commands, prerequisites and migration from older invocations.

```sh
npm test
npm run test:dcat-profile
npm run test:metadata-publication
npm run test:services
npm run test:api-integration
```

Browser and container checks additionally require Playwright Chromium:

```sh
npx playwright install chromium
npm run test:review
npm run test:docker
```

On minimal Linux systems use `npx playwright install --with-deps chromium`. The Docker test creates and removes its own isolated project. It retains logs and evidence under `data/docker-verification/`.

`npm run release:check` checks version/documentation consistency. `npm run release:source` creates a versioned source ZIP, a SHA-256 checksum and a file manifest under `data/releases/`. It refuses an existing version directory and excludes dependencies, build outputs, local jobs, tool state and private environment files. Artifact schema versions and the quality methodology retain their own version numbers. See the [release verification record](docs/releases/1.145.0.md).

## Independent service monitor (Unreleased)

An optional separate process observes configured API/frontend and HTTP/TCP service endpoints, including when the API is unavailable. It has its own German/English page at **http://127.0.0.1:5174/** and a bounded in-memory status-change history. Start it in another terminal after building:

```sh
npm run build -w @sodpub/monitor
npm run start -w @sodpub/monitor
```

The ordinary `npm run dev` stays separate. Optional services start disabled; TCP success means reachability only. Docker profile `monitor` requires a distinct `SODPUB_STATUS_KEY`. See [configuration, Compose startup, access and observation limits](docs/architecture/independent-status-monitor.md). Source compilation and static Compose validation passed; monitor runtime/browser/container checks are deferred.

## Documentation

- [Explicit local named class/property equivalence and path evidence (Unreleased)](docs/architecture/ontology-equivalence.md)
- [Named class conflict checks in reviewed primary/child models (Unreleased)](docs/architecture/ontology-disjointness.md)
- [Explicit local ontology source bundles and original-statement provenance (Unreleased)](docs/architecture/ontology-bundles.md)
- [Local SHACL profiles, retained instance graph assessments and replay (Unreleased)](docs/architecture/instance-shacl.md)
- [Additional reviewed dataset representations across DCAT, CKAN and piveau (Unreleased)](docs/architecture/additional-distributions.md)
- [Native Linux systemd handoff with explicit start/resume bindings (Unreleased)](docs/architecture/native-service.md)
- [Native stopped-data binding, explicit resume and local continuation history (Unreleased)](docs/architecture/native-resume.md)
- [Controlled native API/frontend start, ordered stop and pinned local history (Unreleased)](docs/architecture/native-start.md)
- [Explicit native API/frontend runtime configuration and bound environment (Unreleased)](docs/architecture/native-runtime.md)

- [Native Node frontend serving, API forwarding and runtime configuration (Unreleased)](docs/architecture/native-frontend.md)

- [Combined offline Node/configuration/profile/API-data preparation (Unreleased)](docs/architecture/native-installation.md)

- [Private Node interpreter/dependency preservation and separate preparation (Unreleased)](docs/architecture/node-runtime-preservation.md)

- [Named CKAN/piveau destinations and exact per-dataset selection](docs/architecture/named-portal-targets.md)
- [Opt-in named portal monitoring and configuration-bound incidents](docs/architecture/named-portal-monitoring.md)
- [Local publication handoff across CSV hosting and portal destinations](docs/architecture/publication-handoff.md)
- [Offline semantic RDF replay and observed export software](docs/architecture/semantic-rdf-replay.md)
- [Current CKAN metadata/resource state and optional public CSV comparison](docs/architecture/ckan-state-observation.md)
- [Approved result-CSV hosting and piveau handoff](docs/architecture/public-csv-distribution.md)
- [npm commands and research tasks](docs/architecture/npm-commands.md)
- [Review-bound offline CSV replay](docs/architecture/reviewed-csv-replay.md)
- [Publication metadata and version-bound signoffs](docs/architecture/metadata-publication-workflow.md)
- [Reviewed column-to-vocabulary mapping](docs/architecture/semantic-mapping-review.md)
- [Official DCAT-AP.de assessment and replay](docs/architecture/official-dcat-validation.md)
- [Service dashboard and persistent monitoring](docs/architecture/service-status-dashboard.md)
- [Independent HTTP/TCP service monitor](docs/architecture/independent-status-monitor.md)
- [Node/Docker build identities and file observations](docs/architecture/build-deployment-identity.md)
- [Selected Docker deployment capture and offline inspection](docs/architecture/deployment-observations.md)
- [Private installation-input preservation](docs/architecture/installation-preservation.md)
- [Prepare and verify a new offline installation directory](docs/architecture/installation-materialization.md)
- [Controlled image import and uncertain-outcome observation](docs/architecture/installation-image-import.md)
- [Explicit first-start Compose configuration](docs/architecture/installation-runtime.md)
- [Controlled startup journals and current service observations](docs/architecture/deployment-startup.md)
- [Stop and resume bound existing containers](docs/architecture/deployment-lifecycle.md)
- [Semantic publication handoff: model and retained RDF status](docs/architecture/semantic-publication-handoff.md)
- [Initial CSV execution across datasets](docs/architecture/initial-execution-monitoring.md)
- [Quality methodology](docs/research/quality-methodology.md) and [proposed evaluation protocol](docs/research/evaluation-protocol.md)
- [Study allocation and scoring tools](docs/research/study-tools.md)
- [API specification](docs/api/openapi.json); running API: [Swagger UI](http://localhost:8080/api/docs/swagger)
- [Archived development notes](docs/archive/development-notes-through-1.142.md)

---

# Motivation

Open Government Data portals often suffer from:

- inconsistent CSV structures
- missing metadata
- heterogeneous formats
- lack of provenance
- missing validation pipelines
- undocumented manual interventions
- low interoperability between portals

A file-oriented publication workflow can leave transformation decisions and provenance undocumented. SODPUB investigates how explicit workflow evidence can address this problem.

SODPUB addresses this gap by introducing a workflow-driven publishing and improvement architecture that combines data quality engineering, semantic web standards, and executable BPMN processes.

---

# Scientific Contribution

The proposed research contribution is:

> BPMN-orchestrated provenance-aware dataset improvement workflows for interoperable Open Data publishing.

The research objectives are:

1. Process-aware Open Data publishing
2. Reproducible dataset improvement workflows
3. Automated and human-guided quality enhancement
4. Machine-readable provenance evidence
5. RDF-based process documentation
6. Standards-based metadata generation
7. FAIR and interoperable export packages

---

# Core Architecture (target design)

This diagram describes the intended architecture. The default runtime uses the API queue. The optional version-2 Zeebe adapter now activates eight real API-owned tasks around retained review; the two-stage version-1 model remains for retained bindings. This does not implement distributed computation or establish verified equivalence with the full target model.

```mermaid
flowchart LR
  A[User / Portal Operator] --> B[Web Frontend]
  B --> C[API Gateway / Backend]

  C --> D[File Upload Service]
  D --> E[(Object Storage<br/>Original CSV)]
  C --> F[(PostgreSQL<br/>Jobs, Users, Status, Reports)]

  C --> G[Camunda 8 / Zeebe<br/>BPMN Orchestration]

  G --> H1[1 Pre-Check Worker<br/>Encoding, Separator, Header]
  H1 --> H2[2 Profiling Worker<br/>Types, Missing Values, Duplicates]
  H2 --> H3[3 Validation Worker<br/>CSVW, SHACL, DCAT Rules]
  H3 --> H4[4 Best-Practice Engine<br/>Naming, Datatypes, Units, Structure]
  H4 --> H5[5 Metadata Enrichment<br/>CSVW + DCAT/DCAT-AP.de]
  H5 --> H6[6 Human Review Gateway<br/>Accept / Reject / Justify]
  H6 --> H7[7 CSV Improvement Worker<br/>Improved CSV + ChangeSet]
  H7 --> H8[8 Provenance Worker<br/>PROV-O, BPMN Run Log]
  H8 --> H9[9 RDF Export Worker<br/>Dataset RDF + Process RDF]
  H9 --> H10[10 Report Worker<br/>Quality Before/After]

  H7 --> I1[(Object Storage<br/>Improved CSV)]
  H8 --> I2[(Object Storage<br/>Execution Evidence)]
  H9 --> I3[(Optional RDF Store)]
  H9 --> I4[(Neo4j<br/>Process + Quality Graph)]
  H10 --> I5[(Reports<br/>HTML / PDF / JSON)]

  I1 --> J[Download Package]
  I2 --> J
  I3 --> J
  I4 --> K[Graph Exploration]
  I5 --> J

  J --> A
  K --> A
```
# Workflow Description (target design)

The following responsibilities describe the research design. The status table above identifies which behavior currently executes locally and which parts remain scaffolding or future work.
1. CSV Upload
Users upload CSV files through the frontend or API.
The original dataset is stored unchanged for:
- reproducibility
- auditing
- before/after comparison
- provenance tracking

### 2. Pre-Check Worker
The first worker performs low-level technical validation:
- UTF-8 validation (the local prototype rejects other encodings)
- separator detection
- malformed row detection
- proposed header normalization, subject to review
- BOM handling
- delimiter consistency
- empty column detection
This stage ensures technical processability before semantic analysis.

### 3. Profiling Worker
The profiling worker analyzes dataset characteristics:
- missing values
- duplicate rows
- datatype inference
- outlier detection
- value distribution
- pattern recognition
- cardinality analysis  
The generated profile becomes the basis for automated improvement suggestions.

### 4. Validation Worker
The target validation layer is intended to check:
- CSVW metadata rules
- SHACL constraints
- DCAT requirements
- custom organizational rules  
The local pipeline separates CSV checks from real SHACL execution against the versioned `sodpub-dcat-core-1` shapes. Both generated metadata graphs are checked independently. Effective shapes, engine version, input hashes and findings are preserved for replay. This limited profile does not establish full CSVW or DCAT-AP.de conformance.

### 5. Best-Practice Engine
This component applies improvement recommendations based on:
- W3C CSV on the Web recommendations
- Open Data publication guidelines
- semantic naming conventions
- datatype normalization
- metadata completeness checks
- interoperability heuristics
Examples:
- converting dates into ISO 8601
- normalizing boolean values
- harmonizing column naming
- suggesting URI-compatible identifiers

### 6. Metadata Enrichment
SODPUB automatically generates metadata artifacts:
#### CSVW Metadata
Provides structured table descriptions including:
- column definitions
- datatypes
- language information
- foreign keys
- schema definitions
#### DCAT Metadata
Creates interoperable dataset descriptions for catalog publication.
#### DCAT-AP.de
Targets German Open Data metadata requirements. The generated local draft is not a verified GovData/DCAT-AP.de conformance result.

### 7. Human Review Gateway
Not all improvements should be automated.
The human review stage allows operators to:
- inspect proposed changes
- approve or reject suggestions
- edit proposed target values with a reason
- review contextual metadata through separate stewardship functions
This creates transparent human-in-the-loop governance.

### 8. CSV Improvement Worker
The approved modifications are applied to generate:
- improved CSV datasets
- normalized values
- corrected datatypes
- harmonized structures
Additionally, all modifications are documented in structured change logs.

### 9. Provenance Generation
The provenance layer exports:
- workflow execution history
- executed BPMN tasks
- responsible agents
- applied rules
- transformation activities
using W3C PROV-O.
These artifacts support inspection and replay. Their presence alone does not prove full reproducibility or semantic correctness.
---

# Output Package (local prototype)

```text
sodpub-output/
├── original/
│   └── dataset.csv
├── improved/
│   └── dataset_improved.csv
├── metadata/
│   ├── csvw-metadata.json
│   ├── dcat.ttl
│   └── dcat-ap-de.ttl
├── provenance/
│   ├── prov-o.ttl
│   ├── bpmn-run-log.json
│   └── changeset.json
├── validation/
│   ├── quality-before.json
│   ├── quality-after.json
│   ├── quality-methodology.json
│   ├── shacl-validation.json
│   ├── shacl-shapes.ttl
│   └── shacl-report.ttl
└── report/
    ├── report.html
    └── report.pdf
```

# Output Components
## original/
Contains the unchanged uploaded source dataset.
## improved/
Contains the improved dataset after workflow execution.
## metadata/
Contains semantic metadata representations:
CSVW metadata
DCAT RDF
DCAT-AP.de RDF
## provenance/
Contains workflow provenance and execution evidence.
## validation/
Contains machine-readable quality assessment outputs and semantic validation reports.
## report/
Contains human-readable reports for operators and auditors.

# Output components details:
```text
├── original/  
│   └── dataset.csv  
          📖 The unmodified original file uploaded by the user. It serves as a reference and enables reproducibility as well as before-and-after comparisons.  
├── improved/  
│   └── dataset_improved.csv  
          📖 The CSV file that has been automatically and/or manually improved after applying quality and best-practice rules. Changes include approved header and value normalization. The original upload is retained; unsupported encoding or inconsistent row widths are rejected. No automatic duplicate-row removal is claimed.  
├── metadata/  
│   ├── csvw-metadata.json  
          📖 Generated CSVW metadata draft with column names, source labels, inferred datatypes, dialect and explicitly reviewed vocabulary properties. This does not establish complete CSVW conformance or correct domain semantics; foreign keys and broader ontology/entity mappings require further work.  
│   ├── dcat.ttl  
          📖 RDF/Turtle metadata using DCAT terms for the dataset and distribution, with editable publisher, license and other publication fields. The local SODPUB SHACL core profile is checked; complete catalog-profile conformance requires further validation.  
│   └── dcat-ap-de.ttl  
          📖 RDF metadata draft targeting DCAT-AP.de. Complete profile validation and GovData publication compatibility remain to be verified.  
├── provenance/  
│   ├── prov-o.ttl  
          📖 RDF provenance using PROV-O and documented SODPUB terms. Records every applied change, its original/final values and ordered rules, linked to the run and software agent. Optional personal identity is retained separately in new signoffs, archive receipts and selected audit observations; it is not inserted into these RDF graphs or backfilled into old runs.  
│   ├── bpmn-run-log.json  
          📖 Execution log produced by the local orchestrator, identifying its engine and workflow steps. It is not a Camunda/Zeebe execution trace.  
│   └── changeset.json  
          📖 A structured list of actual applied changes, including original/final values, target positions, applied rules and confidence. Rejected proposals and accepted no-op decisions remain available in the separate review ledger.  
├── validation/  
│   ├── quality-before.json  
          📖 Quality metrics of the original dataset prior to enhancement. These may include metrics such as completeness, consistency, schema errors, or metadata coverage.  
│   ├── quality-after.json  
          📖 Quality metrics following processing by SODPUB. Used for descriptive before/after comparison under a versioned method; unchanged or negative data outcomes are possible. Metadata gains are reported separately from data-only indicators.  
│   └── shacl-report.ttl  
          📖 Engine-produced SHACL findings for the scoped SODPUB DCAT core profile. The companion JSON result records exact input hashes and engine version; packaged shapes allow replay. This is not a full DCAT-AP.de or CSVW conformance certificate.  
└── report/  
    ├── report.html  
          📖 Interactive, human-readable quality and process report in HTML format. Can visualize charts, quality metrics, changes, and workflow results.  
    └── report.pdf  
          📖 Static exported version of the quality report for archiving, academic documentation, or external distribution.  
```
---
# RDF Knowledge Graph Layer
SODPUB exports both:
1. Dataset semantics
2. Process semantics
as RDF.  
This allows:  
- semantic querying
- process mining
- workflow traceability
- quality graph analysis
- provenance reasoning

# Neo4j Integration
## Neo4j is intended as an optional exploration and visualization layer for:
- workflow relationships
- quality issue graphs
- provenance chains
- dataset lineage
- transformation dependencies
### Neo4j is intentionally not treated as the canonical RDF storage layer.
### For full RDF/SPARQL interoperability, an optional triplestore may additionally be used


# Technologies (target architecture)

These choices describe the intended stack. Optional integrations are unconfigured/disabled by default in the local prototype; infrastructure diagrams do not imply a verified deployment.

| Layer | Technology |
|---|---|
| Frontend | React + Vite |
| Backend API | Node.js + Express |
| Workflow Engine | Camunda 8 + Zeebe |
| Workers | Node.js Worker Services |
| Relational Storage | PostgreSQL |
| Object Storage | MinIO / S3 |
| Graph Database | Neo4j |
| RDF Validation | SHACL |
| Metadata Standards | CSVW, DCAT, DCAT-AP.de |
| Provenance | PROV-O |
| Semantic Serialization | RDF/Turtle, JSON-LD |

---
# Target Standards and Principles

The project targets the following standards and principles. Generating an artifact or mentioning a standard does not establish conformance; full external validation and empirical assessment remain separate work.
- W3C DCAT 3
-  DCAT-AP
- DCAT-AP.de
- W3C CSV on the Web
- W3C PROV-O
- SHACL
- RDF 1.1 - 1.2
- FAIR principles

# Example BPMN Workflow (need BPMN modeler engine)
```mermaid
flowchart LR
  A[Upload CSV] --> B[Technical Pre-Check]
  B --> C[Dataset Profiling]
  C --> D[Semantic Validation]
  D --> E[Best-Practice Suggestions]
  E --> F[Human Review]
  F --> G[Apply Improvements]
  G --> H[Generate Metadata]
  H --> I[Generate Provenance]
  I --> J[Export RDF]
  J --> K[Generate Reports]
  K --> L[Download Package]
```

# Docker Infrastructure (target deployment)

The locally verified configuration starts only the frontend and API by default; PostgreSQL audit is optional. The following diagram remains the broader target design. Live Camunda, object storage, graph persistence, authentication services and portal publication have not been verified together. The retained historical MinIO fixture is optional and has no maintained-deployment claim; upstream is now [archived](https://github.com/minio/minio). Docker deployment in the development roadmap refers to this broader target.

```mermaid
flowchart TB
  subgraph Client
    UI[React Frontend]
  end

  subgraph Backend
    API[Node.js / Express API]
    AUTH[Authentication Service]
    WORKERS[Worker Services]
  end

  subgraph Orchestration
    CAMUNDA[Camunda 8]
    ZEEBE[Zeebe Engine]
    OPERATE[Operate]
    TASKLIST[Tasklist]
  end

  subgraph Persistence
    PG[(PostgreSQL)]
    MINIO[(MinIO / S3 Object Storage)]
    NEO4J[(Neo4j)]
    RDF[(Optional RDF Triplestore)]
  end

  subgraph Export
    CSV[Improved CSV]
    CSVW[CSVW Metadata]
    DCAT[DCAT RDF]
    PROV[PROV-O Evidence]
    REPORT[Quality Reports]
  end

  UI --> API
  API --> AUTH
  API --> PG
  API --> MINIO
  API --> ZEEBE

  CAMUNDA --> ZEEBE
  ZEEBE --> WORKERS

  WORKERS --> PG
  WORKERS --> MINIO
  WORKERS --> NEO4J
  WORKERS --> RDF

  WORKERS --> CSV
  WORKERS --> CSVW
  WORKERS --> DCAT
  WORKERS --> PROV
  WORKERS --> REPORT
```

# Intended Use Cases
- Open Government Data portals
- municipal publishing workflows
- research data publishing
- FAIR data infrastructures
- semantic data quality pipelines
- reproducible public sector data engineering

# Research Positioning
- Open Data publishing systems
- workflow management systems
- semantic interoperability frameworks
- provenance-aware data engineering
- reproducible research infrastructures

The framework focuses on improving not only datasets themselves, but also the transparency and reproducibility of the publication lifecycle.

# Vision

SODPUB aims to transform Open Data publication from a mostly manual and opaque activity into a reproducible, semantically interoperable, provenance-aware engineering process.

# Repository Structure

```text
sodpub/
├── README.md              # authoritative project overview and startup guide
├── CHANGELOG.md
├── apps/frontend/         # React workbench
├── services/api/          # local orchestration, monitoring and publication gates
├── services/worker/       # optional real Zeebe adapter and contract inspection
├── packages/core/         # CSV, metadata, validation and evidence generation
├── infra/                 # Docker, database, BPMN and locked validation profile
├── scripts/               # verification and source packaging
├── docs/                  # architecture, research, release and historical notes
└── examples/              # datasets and synthetic research fixtures
```

# Citation
```
@software{sodpub,  
  title={SODPUB: Semantic Open Data Publishing Framework},  
  author={Florian Hahn},  
  year={2026},  
  url={https://github.com/SODIC-research/SODPUB}  
}

```
# License

SODPUB is licensed under the Apache License 2.0.

Third-party evaluation data retain their source licenses. The DWD candidate excerpt uses **CC BY 4.0**, and the Unfallatlas and Münster excerpts use **Data licence Germany – attribution – version 2.0**. Attribution, source snapshots and modifications are documented in the [DWD provenance](docs/research/corpus/K4-dwd-2024.md), [Unfallatlas provenance](docs/research/corpus/K5-unfallatlas-2024.md) and [Münster provenance](docs/research/corpus/K2-muenster-2024.md).

The SODPUB name, logo, visual identity and project branding are not licensed under the Apache License 2.0. They may not be used to imply endorsement, official affiliation or commercial authorization without prior written permission.

Documentation and educational material may be licensed separately where indicated.

## 👩‍🔬 Maintainer

**Florian Hahn**

SODIC Research Group, TU Chemnitz

[Website](https://www.tu-chemnitz.de/informatik/dm/team/fh.php.en) — Contact: `florian.hahn@informatik.tu-chemnitz.de`

# Currently in Development

The delivery target is **30 November 2026**. Implemented capabilities are grouped under **Development Done** below. The remaining work is limited to these two completion blocks:

1. **Release verification, 23-30 November 2026:** run functional, browser, Node.js/Docker and recovery checks, complete maintainer-led portal acceptance, fix failures and prepare the checked release evidence. The [verification entry](docs/architecture/npm-commands.md#release-verification-window) retains the existing suites' outcomes in one new run directory. Until this window, implementation and compilation take priority.
2. **Scientific comparison, 23-30 November 2026:** connect the prepared evaluation evidence to survey rankings comparing SODPUB with other tools. The actual empirical study follows later; implemented evaluation tooling is not a completed study.

The [delivery plan](docs/technical-delivery-2026-11-30.md) records the schedule and completion evidence. Detailed feature histories and verification limits remain in the [implementation status](docs/implementation-status.md).

# Future Development Directions

These extend the current tool after technical closeout:

- **Broader automatic ontology alignment and entity modeling:** extend the implemented reviewed mappings, local ontology rules, entity relations and graph composition.
- **Distributed deployment and identity:** multiple API writers, stronger tenant isolation, federated identities and more automated operations beyond the current single-owner model.
- **Additional portal and storage integrations:** portal-specific plugins and wider deployment scenarios after the existing CKAN/piveau workflows are evaluated.
- **Assisted metadata enrichment:** LLM recommendations, translation services and broader multilingual enrichment beyond the implemented reviewed fields.
- **Advanced process mining:** OCEL and dedicated conformance, variant and duration analysis beyond the implemented process-event/XES exports.
- **Broader graph services:** SPARQL federation, larger graph scopes and stronger reasoning/constraint support.
- **Extended scientific benchmarks:** larger independent corpora and validated FAIR maturity assessment beyond the current descriptive indicators.

# Development Done

Updated **12 November 2026**. The following areas are implemented for the local research prototype. The finalized **1.145.0** baseline and later **Unreleased** source changes are distinguished in the changelog. Here, done means implemented in code; release verification and empirical validation remain in the completion blocks above.

- **CSV intake, quality improvement and review:** preserved CSV values and explicit datatypes, source-bound uploads and previews, individual/bulk decisions, paged review, saved drafts and cross-session recovery, descriptive quality indicators and HTML/PDF reports. See [review recovery](docs/architecture/csv-review-resumption.md) and [quality methodology](docs/research/quality-methodology.md).
- **Metadata and semantic modeling:** reviewed DCAT-AP.de/CSVW metadata, controlled vocabularies, multilingual fields and [language-tagged ontology text values](docs/architecture/literal-languages.md), reusable templates with direct loading of saved metadata, curated mappings and current modeling drafts, [ontology input reuse across jobs and installations](docs/architecture/ontology-source-reuse.md), locked SHACL validation profiles, reviewed ontology/property/class rules, primary/child entity models, cross-dataset references, local instance RDF and retained graph compositions. See [semantic validation](docs/architecture/semantic-validation.md) and [graph composition](docs/architecture/composed-rdf.md).
- **Reproducible processing and research evidence:** local/Zeebe pipeline execution, owned Node computation, bounded admission, cooperative shutdown, execution/writer checkpoints, working-output revisions, provenance, retained packages/collections, offline CSV/RDF replay, process-event/XES exports and evaluation preparation. See [computation architecture](docs/architecture/semantic-computation.md), [working revisions](docs/architecture/working-revisions.md) and [empirical evaluation preparation](docs/research/empirical-evaluation.md).
- **Reviewed publication:** CKAN and piveau destinations, named portal/dataset bindings, previews and approval gates, object-storage/public CSV and RDF hosting, [current public-file observations](docs/architecture/public-distribution-observation.md), publication history, remote-state comparison, [printable handoff reports](docs/architecture/publication-handoff.md#printable-private-handoff-report) and explicit predecessor handoff. Live portal acceptance remains part of release verification. See the [CKAN connector](docs/architecture/ckan-publication-connector.md) and the linked publication guides in the implementation status.
- **Workbench and service operation:** connected dataset/review/model/publication work areas, actionable publication prerequisites with matching area links, visible current jobs and activity, guarded background operations, bilingual/deferred frontend loading, unsaved-work protection, service status and incident views, optional personal reviewer accounts and account-bound approvals. See [reviewer identities](docs/architecture/personal-reviewer-identities.md).
- **Node.js/Docker deployment and preservation:** Compose services, production frontend serving, build/software identities, retained images and Node runtime bytes, whole-data snapshots/restoration, explicit capacity profiles, installation preparation, native supervision/resume, existing-container stop/resume, controlled candidate replacement, maintenance gateway/cutover and retained handoff evidence. The [operator path](docs/operations/operator-path.md) connects dataset publication and installation handoff. See [installation preservation](docs/architecture/installation-preservation.md), [Docker replacement](docs/architecture/deployment-replacement.md) and [native lifecycle](docs/architecture/native-start.md).
- **Developer and release foundation:** consolidated npm entry points, generated OpenAPI, build/type checks, existing CI/test harnesses, release/source evidence, changelog/citation material and Apache-2.0 project documentation with the documented branding exceptions. See the [npm command guide](docs/architecture/npm-commands.md) and [implementation status](docs/implementation-status.md).
