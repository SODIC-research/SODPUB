# Historical development notes through 1.142

Archived on 2026-09-26 from the previous root README. This is historical material; the [root README](../../README.md) and [changelog](../../CHANGELOG.md) govern current behavior. Earlier version and readiness claims are not release or deployment evidence.

# SODPUB — Semantic Open Data Publishing and Improvement Framework

SODPUB is a BPMN-oriented research prototype for CSV-based Open Data publishing workflows. The locally executable workflow analyses CSV structure and heuristic quality indicators, proposes changes for individual human review, generates metadata and provenance drafts, and packages the result with the unchanged original. Its research objectives include semantic interoperability and auditable publication; these objectives are not claims of demonstrated effectiveness or complete standards conformance.

The project is designed as a foundation for a dissertation contribution and for scientific reuse. It implements the core workflow described in the SODPUB architecture:

```text
CSV upload
→ technical pre-check
→ dataset profiling
→ validation
→ best-practice suggestion generation
→ human review gateway
→ CSV improvement
→ metadata generation
→ provenance generation
→ RDF export
→ quality reporting
→ downloadable evidence package
```

## Current implementation status

Status reviewed on 2026-09-26. This **local working tree** contains the runnable TypeScript monorepo and unreleased corrections described below. The [public GitHub repository](https://github.com/SODIC-research/SODPUB) was last checked on 2026-09-17 and contained the project description and license, without the application source or a runnable release. Local package versions, changelog headings and generated readiness reports are not evidence of a published release.

| Area | Local implementation and boundary |
|---|---|
| CSV processing | UTF-8 parsing, quote-aware delimiter detection, profiling and proposals. Duplicate/empty labels retain separate positional values. Invalid encoding and uneven row widths fail explicitly. |
| Individual review | Every proposal can be accepted/rejected or edited with a reason in both workbench modes. Submission, persisted decisions and authenticated package download are exercised in browser tests. |
| Quality indicators | Versioned descriptive heuristic `sodpub-quality-2`, observed metadata checks, separate data-only indicators, and prevention of aggregation across scoring versions. No empirical effectiveness or FAIR score claim. |
| Metadata and evidence | CSVW/DCAT/PROV-O drafts, before/after reports, actual changes, review ledger, checksums and ZIP export. Presence and integrity do not establish semantic correctness. |
| Orchestration | The executable path uses the API's local orchestrator. BPMN and Zeebe scaffolding exist; the worker currently dispatches simulation results rather than the complete CSV task implementation. |
| Semantic validation | RDF parsing and real SHACL execution through `rdf-validate-shacl` against `sodpub-dcat-core-1`, separately for both metadata graphs. Shapes, input hashes and findings are packaged; full CSVW/DCAT-AP.de conformance remains outside this profile. |
| Official DCAT assessment | Dataset metadata editor/API and CLI execute the locked GovData 3.0 SHACL files with 16 direct vocabulary imports. Structured contact/period fields, findings, replayable snapshots and current-result publication gates are implemented. This does not establish hosted-validator equivalence or GovData acceptance. |
| Publication signoffs | Approvals bind each role's decision to the validated draft, both RDF files and profile lock. Changed metadata requires renewed approval; identical revalidation preserves valid decisions. [Verification](../research/signoff-binding-verification.md) covers stale/legacy approvals, role checks and stable RDF generation. Independent reviewer identity and downstream payload preparation remain separate. |
| Study preparation | Reproducible pilot allocation and independent reference-based repair scoring, including introduced errors and ambiguous/unscorable outcomes. No participant study has been executed. |
| Local Docker runtime | Digest-pinned builds, built frontend/API, explicit profile setup and persistent volumes; 15 real-container checks cover browser review, official assessment, replay, download, recreation, persistent monitoring and PostgreSQL outage/recovery with the dashboard closed. Full target deployment remains unverified. |
| Service dashboard | Job-independent probes, API background sampling, stale-result detection, persistent bounded history and confirmed incident alerts. Unconfigured/unknown states remain distinct. Independent monitoring and external notifications remain separate work. |
| External systems | Optional adapters and infrastructure templates exist. They are disabled/unconfigured by default; local tests do not demonstrate production deployment or live portal publication. |

See [implementation status](../implementation-status.md), [quality methodology](../research/quality-methodology.md), [current verification](../research/metadata-publication-verification.md), [publication metadata workflow](../architecture/metadata-publication-workflow.md), [official DCAT assessment](../architecture/official-dcat-validation.md), and the [proposed evaluation protocol](../research/evaluation-protocol.md) with [measurement tools](../research/study-tools.md). Later version-specific sections describe development history and generated contracts; this status table governs executable-behavior claims.

Implemented:

- React frontend for CSV upload, review, publication preparation, and download
- Open Data Steward mode for non-technical publication review and approval workflows
- Expert mode for evidence, quality, provenance, readiness, graph, research, and API documentation inspection
- Node.js API for job handling
- TypeScript core package for the SODPUB pipeline
- CSV separator detection, parsing, profiling, and improvement
- ChangeSet generation
- Quality before/after reports
- CSVW metadata generation
- DCAT and DCAT-AP.de Turtle generation
- PROV-O Turtle generation
- executed SHACL validation, replayable shape snapshots and RDF/JSON findings
- local workflow run log generation (not a Camunda execution trace)
- HTML and PDF report generation
- downloadable ZIP evidence package
- run-level output manifest
- data dictionary for inferred CSV schema
- JSON-LD dataset export
- RDF quality measurements using a DQV-style structure
- Neo4j Cypher import script and graph JSON export
- Camunda 8 BPMN model draft
- Camunda worker skeleton for Zeebe-based execution
- Verified local Docker Compose workflow, with optional integration scaffolding

The default runtime mode is a local orchestrator inside the API. This makes the prototype immediately testable without requiring a full Camunda stack. The BPMN file and worker service are included so that the local orchestration can later be replaced by Camunda 8 / Zeebe execution.


## Developer quickstart

```bash
npm ci
npm run build
npm test
npx playwright install chromium
npm run test:review
npm run validate:demo
npm run doctor
```

The generated OpenAPI specification is available at `GET /api/docs/openapi.json`. CLI command documentation is available at `GET /api/cli/commands`. Privacy screening artifacts are available at `GET /api/jobs/:jobId/privacy`. Redaction artifacts are available at `GET /api/jobs/:jobId/redaction`. Privacy-aware release candidate artifacts are available at `GET /api/jobs/:jobId/release-candidate`. Public release bundle artifacts are available at `GET /api/jobs/:jobId/public-release`. Repository deposit artifacts are available at `GET /api/jobs/:jobId/deposit`. Supply-chain artifacts are available at `GET /api/jobs/:jobId/supply-chain`. Security hardening artifacts are available at `GET /api/jobs/:jobId/security-hardening`. Frontend readiness artifacts are available at `GET /api/jobs/:jobId/frontend-readiness`. Integration health artifacts are available at `GET /api/jobs/:jobId/integration-health`. Zeebe cutover artifacts are available at `GET /api/jobs/:jobId/zeebe-cutover`. Maintainability artifacts are available at `GET /api/jobs/:jobId/maintainability`. Refactoring execution artifacts are available at `GET /api/jobs/:jobId/refactoring`. API router modularization artifacts are available at `GET /api/jobs/:jobId/api-router-modularization`. Artifact router extraction artifacts are available at `GET /api/jobs/:jobId/artifact-router-extraction`. Ops router extraction artifacts are available at `GET /api/jobs/:jobId/ops-router-extraction`. Readiness artifact router extraction artifacts are available at `GET /api/jobs/:jobId/readiness-router-extraction`. Stewardship router extraction artifacts are available at `GET /api/jobs/:jobId/stewardship-router-extraction`. Publication package router extraction artifacts are available at `GET /api/jobs/:jobId/publication-package-router-extraction`. Connector router extraction artifacts are available at `GET /api/jobs/:jobId/connector-router-extraction`. Privacy validation router extraction artifacts are available at `GET /api/jobs/:jobId/privacy-validation-router-extraction`. Job lifecycle router extraction artifacts are available at `GET /api/jobs/:jobId/job-lifecycle-router-extraction`. Approval operator router extraction artifacts are available at `GET /api/jobs/:jobId/approval-operator-router-extraction`. Runtime worker router extraction artifacts are available at `GET /api/jobs/:jobId/runtime-worker-router-extraction`. Orchestration overview router extraction artifacts are available at `GET /api/jobs/:jobId/orchestration-overview-router-extraction`. Evaluation router extraction artifacts are available at `GET /api/jobs/:jobId/evaluation-router-extraction`. Preview artifact access router extraction artifacts are available at `GET /api/jobs/:jobId/preview-artifact-access-router-extraction`. Domain artifact summary router extraction artifacts are available at `GET /api/jobs/:jobId/domain-artifact-summary-router-extraction`. Legacy artifact audit router extraction artifacts are available at `GET /api/jobs/:jobId/legacy-artifact-audit-router-extraction`. API bootstrap composition artifacts are available at `GET /api/jobs/:jobId/api-bootstrap-composition`. API integration harness artifacts are available at `GET /api/jobs/:jobId/api-integration-harness`. Docs router extraction artifacts are available at `GET /api/jobs/:jobId/docs-router-extraction`. Developer guide artifacts are available at `GET /api/docs/guides` and as JSON files inside each evidence package under `docs/`.

## Scientific motivation

Open Government Data publishing is often treated as a file upload activity. In practice, however, publication quality depends on many process-level decisions:

- whether the CSV file is technically readable
- whether delimiters, encoding, and headers are consistent
- whether datatypes are explicit and reusable
- whether metadata are complete
- whether transformations are documented
- whether validation results are preserved
- whether humans approved ambiguous changes
- whether the final output is reproducible and auditable

SODPUB treats dataset publishing as an executable, evidence-producing workflow. The main research contribution is not only improved data quality, but a reproducible publishing process that produces machine-readable evidence for each run.

## Architecture overview (target design)

The following diagrams include planned components. The local runtime and unverified integrations are distinguished in the status table above.

```mermaid
flowchart LR
  A[User / Portal Operator] --> B[Web Frontend]
  B --> C[API Gateway / Backend]

  C --> D[File Upload Service]
  D --> E[(Object Storage or Job Directory<br/>Original CSV)]
  C --> F[(Job Repository<br/>Status, Reports, Decisions)]

  C --> G[Local Orchestrator or Camunda 8 / Zeebe]

  G --> H1[1 Pre-Check Worker<br/>Encoding, Separator, Header]
  H1 --> H2[2 Profiling Worker<br/>Types, Missing Values, Duplicates]
  H2 --> H3[3 Validation Worker<br/>CSVW, SHACL, DCAT Rules]
  H3 --> H4[4 Best-Practice Engine<br/>Naming, Datatypes, Units, Structure]
  H4 --> H5[5 Human Review Gateway<br/>Accept / Reject / Justify]
  H5 --> H6[6 CSV Improvement Worker<br/>Improved CSV + ChangeSet]
  H6 --> H7[7 Metadata Worker<br/>CSVW + DCAT + DCAT-AP.de]
  H7 --> H8[8 Provenance Worker<br/>PROV-O + BPMN Run Log]
  H8 --> H9[9 RDF Export Worker<br/>Dataset RDF + Process RDF]
  H9 --> H10[10 Report Worker<br/>Quality Before/After]

  H6 --> I1[(Improved CSV)]
  H8 --> I2[(Execution Evidence)]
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

## Docker infrastructure overview (target design)

The verified default consists of the frontend and API, with persistent job/profile volumes and optional PostgreSQL audit. The larger diagram includes future integrations; see the [local Docker workflow](../architecture/docker-local-workflow.md) and [verification record](../research/docker-verification.md).

```mermaid
flowchart TB
  subgraph Client
    UI[React Frontend]
  end

  subgraph Backend
    API[Node.js / Express API]
    WORKERS[Camunda Worker Service]
  end

  subgraph Orchestration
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
  API --> PG
  API --> MINIO
  API --> ZEEBE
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

## Output package

Each completed SODPUB run produces the following evidence package:

```text
sodpub-output/
├── README.md
├── manifest.json
├── original/
│   └── dataset.csv
├── improved/
│   └── dataset_improved.csv
├── metadata/
│   ├── csvw-metadata.json
│   ├── data-dictionary.json
│   ├── dcat.ttl
│   ├── dcat.jsonld
│   └── dcat-ap-de.ttl
├── provenance/
│   ├── prov-o.ttl
│   ├── bpmn-run-log.json
│   ├── bpmn-run-log-initial.json
│   ├── review-decisions.json
│   ├── suggestions.json
│   └── changeset.json
├── validation/
│   ├── quality-before.json
│   ├── quality-after.json
│   ├── quality.ttl
│   ├── validation-result.json
│   ├── validation-result-after.json
│   └── shacl-report.ttl
├── graph/
│   ├── neo4j-import.cypher
│   └── process-quality-graph.json
└── report/
    ├── report.html
    └── report.pdf
```

### original/dataset.csv

The unchanged file uploaded by the user. It is preserved so that every run can be reproduced and compared against the original input.

### improved/dataset_improved.csv

The improved CSV file after accepted changes have been applied. Improvements can include header normalization, whitespace normalization, boolean normalization, decimal normalization, and date normalization.

### metadata/csvw-metadata.json

A W3C CSV on the Web compatible metadata description. It describes the table, columns, datatypes, null values, and the dialect used to parse the CSV.

### metadata/data-dictionary.json

A machine-readable data dictionary derived from the improved dataset. It contains normalized column names, original source titles, inferred datatypes, missing-value counts, distinct-value counts, and example values.

### metadata/dcat.ttl

A DCAT RDF/Turtle description of the dataset and its CSV distribution. It is intended for catalog interoperability and semantic publication.

### metadata/dcat.jsonld

A JSON-LD representation of the dataset metadata. It is useful for web publication, machine-readable landing pages, and lightweight semantic reuse.

### metadata/dcat-ap-de.ttl

A DCAT-AP.de-oriented RDF/Turtle description. It extends the basic DCAT output with German Open Government Data publication assumptions.

### provenance/prov-o.ttl

A PROV-O RDF/Turtle description of the process run. It models the original dataset, the improved dataset, the SODPUB workflow run, generated metadata, and the responsible software agent.

### provenance/bpmn-run-log.json

A technical execution log of the workflow. It records executed steps, timestamps, statuses, and relevant artefact paths.

### provenance/review-decisions.json

The recorded human-in-the-loop decisions. Each suggested change can be accepted or rejected with an optional rationale.

### provenance/changeset.json

A structured list of actual applied changes, excluding rejected proposals and accepted values equal to their source. It records column position, source label, old/new values and the composed rules. The separate review ledger includes every accepted and rejected decision.

### validation/quality-before.json

Quality metrics before applying improvements. It includes completeness, consistency, metadata coverage, technical quality, and an overall score.

### validation/quality-after.json

Quality metrics after applying approved improvements. It provides a direct comparison to the original dataset.

### validation/quality.ttl

An RDF representation of before/after quality measurements. It makes the quality improvement of a SODPUB run queryable and linkable to the dataset and workflow execution.

### validation/shacl-report.ttl

An engine-generated SHACL report for the versioned SODPUB DCAT core profile. Results are linked with `sh:result` and identify the artifact, focus node and property. `shacl-validation.json` records the engine, input hashes and limitations; `shacl-shapes.ttl` preserves the executed profile. `shaclConformant` is true only after a successful engine run; before review, `semanticValidation.status` is `not-run`. `csvwConformant` remains a legacy name for internal CSV structural checks. Neither field establishes full CSVW or DCAT-AP.de conformance. See [semantic validation and replay](../architecture/semantic-validation.md).

### graph/neo4j-import.cypher

A Cypher script for importing the generated process, dataset, quality, column, rule, and change nodes into Neo4j. Neo4j is treated as an exploration layer, not as the canonical RDF store.

### graph/process-quality-graph.json

A property-graph style JSON export of the SODPUB run. It mirrors the Neo4j import structure and can be used by custom visualizations.

### report/report.html

A human-readable report showing the main quality metrics, accepted changes, rejected changes, and generated artefacts.

### report/report.pdf

A static PDF version of the report for documentation, archival, and project communication.

## Repository structure

```text
sodpub/
├── apps/
│   └── frontend/
├── services/
│   ├── api/
│   └── worker/
├── packages/
│   └── core/
├── infra/
│   ├── bpmn/
│   └── docker/
├── examples/
│   └── datasets/
├── docs/
├── docker-compose.yml
├── package.json
└── README.md
```

## Quick start without Camunda

Install dependencies:

```bash
npm install
```

Run the API and frontend in development mode:

```bash
npm run dev
```

Frontend:

```text
http://localhost:5173
```

API:

```text
http://localhost:8080
```

Upload a CSV file in the frontend, review the generated suggestions, approve them, and download the resulting evidence package.

Run the local CLI demo:

```bash
npm run demo
```

The demo processes `examples/datasets/accidents-sample.csv` and writes a complete evidence package to `data/demo/<jobId>/sodpub-output.zip`.

## Quick start with Docker

With Docker running in Linux-container mode, build the core services, install the locked official validation profile and start the local workflow:

```bash
docker compose build api frontend
docker compose run --rm --no-deps profile-init
docker compose up -d --wait api frontend
```

The frontend is available at:

```text
http://localhost:5173
```

The API is available at:

```text
http://localhost:8080
```

Only the frontend and API start by default. The profile setup needs network access on first use; without it, CSV review works but official metadata approval remains blocked. No host Node installation or application `.env` is required. `docker compose down` stops the core services and retains named volumes; adding `--volumes` deletes persisted data. See the [Docker workflow](../architecture/docker-local-workflow.md) for optional PostgreSQL audit, persistence and the repeatable `npm run test:docker` checks.

## API endpoints

### GET /api/ops/services

Returns current service probes, confirmed incidents and a bounded persistent event history. Open **Service-Status** in the workbench's top action bar without selecting a job. The API samples in the background by default; browser refresh is independent. Old results are marked stale, and failed, degraded, unconfigured and unknown states remain distinct. See the [operating instructions](../architecture/service-status-dashboard.md) and [verification record](../research/monitoring-persistence-verification.md).

### GET /health

Returns the API health state.

### POST /api/jobs

Creates a new SODPUB job from an uploaded CSV file.

Form field:

```text
file
```

### GET /api/jobs

Lists known jobs.

### GET /api/jobs/:jobId

Returns the status and metadata of a single job.

### GET /api/jobs/:jobId/suggestions

Returns the proposed changes generated by the best-practice engine.

### POST /api/jobs/:jobId/review

Applies review decisions and completes the workflow.

Example body:

```json
{
  "acceptAll": true
}
```

Example body with individual decisions:

```json
{
  "decisions": [
    {
      "suggestionId": "chg_000001",
      "accepted": true,
      "rationale": "Safe normalization"
    }
  ]
}
```

### GET /api/jobs/:jobId/download

Downloads the generated evidence package as ZIP.

## Camunda integration

The project includes a BPMN model in:

```text
infra/bpmn/sodpub.bpmn
```

The BPMN model describes service tasks and a human review stage. The worker service in `services/worker` contains a Zeebe subscription skeleton; its handlers currently return dispatch simulation results. Task execution, durable review continuation and failure recovery still need implementation and validation before claiming runtime equivalence with the local pipeline.

The current default mode is local execution inside the API. This is intentional for fast research prototyping. The Camunda mode can be activated later by connecting the API to Zeebe, deploying the BPMN model, and using the worker service as the task executor.

## Why local orchestration first?

A local orchestrator makes the prototype testable and reproducible without requiring the full Camunda stack. It also makes unit testing easier. Camunda should become the production-grade process engine once the worker interfaces, BPMN variables, and human task semantics are stable.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, TypeScript |
| Backend API | Node.js, Express, TypeScript |
| Workflow Core | TypeScript |
| Workflow Model | BPMN 2.0 |
| Camunda Runtime | Camunda 8 / Zeebe subscription scaffolding; simulated task dispatch |
| CSV Parsing | csv-parse, csv-stringify |
| RDF Export | RDF/JS terms and N3 Turtle serialization/parsing |
| Report Export | HTML, PDFKit |
| Package Export | ZIP archive |
| Optional Graph Layer | Neo4j |
| Optional Object Storage | MinIO / S3 |
| Optional RDF Layer | RDF triplestore |

## Research positioning

SODPUB sits between:

- Open Data publishing systems
- workflow management systems
- data quality pipelines
- semantic web tooling
- provenance-aware research infrastructure
- FAIR data engineering

Its main contribution is the combination of dataset improvement, metadata enrichment, process execution, human approval, and evidence export in one reproducible workflow.

## Validation commands

The generated repository was checked with:

```bash
npm install
npm run build
npm run demo
```

## Planned next steps

- Replace local orchestration with production Camunda 8 execution
- Add real user task integration through Tasklist
- Add configurable SHACL shapes
- Add CKAN and GovData connectors
- Add RDF store persistence
- Add Neo4j visualization import
- Add PostgreSQL-backed job repository
- Add MinIO-backed file storage
- Add authentication and project spaces
- Add benchmark datasets for evaluation
- Add scientific evaluation scripts

## License

The [public repository license](https://github.com/SODIC-research/SODPUB/blob/main/LICENSE) is Apache-2.0. Its README reserves the SODPUB name, logo, visual identity and branding: they must not imply endorsement, official affiliation or commercial authorization without prior written permission. Documentation may have a separate license where explicitly indicated.

This local archive still contains an MIT [LICENSE](../../LICENSE). That discrepancy must be resolved explicitly before publishing this source tree; these changes do not silently relicense existing material. No separate CC BY grant is inferred for documentation or examples.

## Citation

```bibtex
@software{sodpub,
  title = {SODPUB: Semantic Open Data Publishing Framework},
  author = {Hahn, Florian},
  year = {2026},
  url = {https://github.com/SODIC-research/SODPUB}
}
```

---

# v0.3.0 Additions

## Evidence Package Validator

SODPUB now contains a validator for generated evidence packages. It checks whether all required artifacts listed in `manifest.json` exist, whether review counters are internally consistent and whether the before/after quality values are plausible.

```bash
npm run validate:demo
npm run doctor
```

The validator can also be used directly:

```bash
node packages/core/dist/validatePackage.js path/to/sodpub-output
```

## Integrity Checks

Every completed evidence package now contains:

```text
checksums-sha256.txt
```

This file records SHA-256 hashes for all generated artifacts and supports long-term reproducibility, archival verification and scientific reuse.

## API Contract

The repository includes an OpenAPI 3.1 contract at:

```text
docs/api/openapi.yaml
```

It documents the intended API surface for uploading CSV files, reviewing suggestions, completing workflows and downloading generated evidence packages.

## Persistence Schema

A reference PostgreSQL schema is available at:

```text
infra/db/001_initial_schema.sql
```

It models jobs, generated artifacts and human review decisions. The schema is intentionally minimal and can be extended for users, organizations, portal connectors and authorization policies.

## SHACL Shapes

A first DCAT-oriented SHACL shape file is available at:

```text
infra/shacl/dcat-dataset-shapes.ttl
```

The local pipeline executes these versioned core shapes through `rdf-validate-shacl`. After building, `npm run validate:rdf -- /path/to/sodpub-output` checks recorded hashes and repeats that limited core validation. For the [official DCAT-AP.de assessment](../architecture/official-dcat-validation.md), install assets with `npm run profile:fetch`, then validate saved metadata in the workbench editor or use `npm run validate:dcat-ap-de -- <package-directory> <profile-cache> <new-assessment-directory>`. Official findings are separate from the Expert Quality core-profile result. Only a successful official result bound to the current reviewed draft can grant metadata approval.

## Testing

Core tests can be executed with:

```bash
npm test
```

Tests cover CSV integrity, composed changes, decision validation, scoring evidence, version compatibility, independent reference metrics and evidence packages. `npm run test:review` covers individual review and the metadata editor in the browser. After fetching official assets, `npm run test:dcat-profile` and `npm run test:metadata-publication` test real conformance, revision conflicts, stale/failed evidence and publication gates. See the [current verification record](../research/metadata-publication-verification.md).


## Prototype status: v0.4.0

Version 0.4.0 extends the evidence package with a rule catalog, schema profile, human-review matrix, rule-result summary, quality delta, environment snapshot and replay script. The goal is to make every generated package inspectable as a scientific artifact rather than only as a software output.

The current validation command checks 24 artifacts in the generated evidence package.

```bash
npm run validate:demo
npm run doctor
```



## v0.6.0 Additions

This version adds a stronger research and governance layer around the evidence package:

- publishability assessment for machine-readable publication readiness
- DCAT/DCAT-AP.de profile compliance artifact
- risk register for transformation and metadata risks
- automation policy separating automatic, human-review and report-only operations
- research claim trace linking dissertation claims to concrete evidence artifacts
- `CITATION.cff` generation for scientific reuse
- Camunda worker contract documentation
- CKAN connector design notes
- PostgreSQL audit tables for evidence artifacts and review decisions


## Version 0.6.0 additions

This version extends the evidence package with five new artifacts:

- `validation/fair-assessment.json` for transparent FAIR-oriented scoring
- `validation/interoperability-score.json` for process-level interoperability readiness
- `metadata/semantic-mapping-suggestions.json` for reviewable predicate suggestions
- `provenance/replay-plan.json` for deterministic rerun documentation
- `connectors/ckan-package-preview.json` for a non-destructive CKAN export preview

These artifacts strengthen the scientific reuse case because they connect the technical pipeline with explicit evaluation variables, reproducibility evidence and portal publication preparation.


## v0.7.0 reuse artifacts

SODPUB additionally generates reuse-oriented packaging artifacts: `metadata/datapackage.json`, `reproducibility/ro-crate-metadata.json`, `reproducibility/spdx-lite.json`, `provenance/workflow-trace.json`, `connectors/portal-connector-contract.json`, and `validation/evaluation-snapshot.json`. These artifacts make the generated evidence package easier to reuse in GitHub repositories, research object archives, evaluation scripts and future portal connectors.


## API Integration Harness

Run the executable initial API integration harness with:

```bash
npm run test:api-integration
```

The harness starts the router-composed API with a temporary data directory, verifies authentication, creates and completes a job, checks readiness artifacts, exercises stewardship mutations, approval signoff mutation, runtime equivalence recomputation, package refresh, artifact download safety, CKAN fail-closed behavior, and evaluation exports.


## Frontend Smoke Harness

Run the frontend static smoke harness with:

```bash
npm run test:frontend-smoke
```

Run the combined pilot smoke suite with:

```bash
npm run test:pilot-smoke
```

The frontend harness builds the Vite frontend, checks the static asset bundle, verifies source-level coverage of central workflow API surfaces, and writes smoke reports to `data/frontend-smoke`.


## Connector Smoke Harness

Run the connector fail-closed smoke harness with:

```bash
npm run test:connector-smoke
```

The combined pilot smoke suite now runs API integration, connector smoke, and frontend smoke checks:

```bash
npm run test:pilot-smoke
```

The connector harness starts the API with a temporary data directory, creates and completes a job, clears connector environment variables, and verifies role-denied plus fail-closed behavior for CKAN, RDF Store, Neo4j, and S3-compatible object storage.


## Configured Connector Harness

Run the configured connector harness with local mock services:

```bash
npm run test:configured-connectors
```

The combined pilot smoke suite now runs API integration, fail-closed connector smoke, configured connector mock tests, and frontend smoke checks:

```bash
npm run test:pilot-smoke
```

The configured connector harness starts local mock services for CKAN, RDF Graph Store, and S3-compatible object storage, points the API connector environment at those mocks, creates and completes a job, and verifies configured success paths plus role boundaries.


## Neo4j Configured Harness

Run the conditional Neo4j configured harness with:

```bash
npm run test:neo4j-configured
```

By default this command writes an explicit passing skipped report. To execute real Neo4j configured import and smoke-query tests, provide a disposable Neo4j Bolt service and run:

```bash
SODPUB_RUN_NEO4J_CONFIGURED=true \
NEO4J_URI=bolt://127.0.0.1:7687 \
NEO4J_USER=neo4j \
NEO4J_PASSWORD=test-password \
npm run test:neo4j-configured
```

The combined pilot smoke suite now includes the conditional Neo4j configured harness.


## Pilot Readiness Gate

Run the pilot readiness aggregator after the smoke harnesses have produced their reports:

```bash
npm run pilot:readiness
```

Run the full pilot check pipeline with:

```bash
npm run pilot:full
```

The readiness gate aggregates API integration, connector smoke, configured connector, conditional Neo4j, and frontend smoke reports into `data/pilot-readiness/pilot-readiness-report.json` and `data/pilot-readiness/pilot-readiness-checklist.json`.


## Pilot Deployment Pack

Generate the operator-facing pilot deployment package after `pilot:full` has passed:

```bash
npm run pilot:deployment
```

Run the full pilot release preparation pipeline with:

```bash
npm run pilot:release
```

The deployment pack writes `data/pilot-deployment/pilot-deployment-checklist.json`, `data/pilot-deployment/pilot-operator-runbook.json`, and `data/pilot-deployment/pilot-handover-report.json`.


## Pilot Rehearsal Pack

Generate a pilot rehearsal plan after `pilot:release` has passed:

```bash
npm run pilot:rehearsal
```

Run the full pilot rehearsal preparation pipeline with:

```bash
npm run pilot:rehearsal-full
```

The rehearsal pack writes `data/pilot-rehearsal/pilot-rehearsal-plan.json`, `data/pilot-rehearsal/pilot-rehearsal-observation-log-template.json`, and `data/pilot-rehearsal/pilot-rehearsal-decision-record.json`.


## Pilot Rehearsal Execution

Generate execution-ready session artifacts after `pilot:rehearsal-full` has passed:

```bash
npm run pilot:rehearsal-execution
```

Run the complete session-preparation pipeline with:

```bash
npm run pilot:session-ready
```

The execution layer writes `data/pilot-rehearsal-execution/pilot-rehearsal-session-brief.json`, `data/pilot-rehearsal-execution/pilot-rehearsal-observation-workbook.json`, `data/pilot-rehearsal-execution/pilot-rehearsal-acceptance-worksheet.json`, and `data/pilot-rehearsal-execution/pilot-rehearsal-execution-readiness.json`.


## Pilot Dataset Execution

Execute a representative dataset publishing run after `pilot:session-ready` has passed:

```bash
npm run pilot:dataset-execution
```

Run the full session and dataset readiness pipeline with:

```bash
npm run pilot:dataset-ready
```

The dataset execution layer writes `data/pilot-dataset-execution/pilot-dataset-execution-report.json`, `data/pilot-dataset-execution/pilot-dataset-evidence-summary.json`, and `data/pilot-dataset-execution/pilot-dataset-execution-decision.json`.


## Pilot Evaluation Metrics

Aggregate pilot readiness, deployment, rehearsal, execution, and dataset-execution reports into evaluation-ready metrics:

```bash
npm run pilot:evaluation-metrics
```

Run the full evaluation preparation pipeline with:

```bash
npm run pilot:evaluation-ready
```

The metrics layer writes `data/pilot-evaluation-metrics/pilot-evaluation-metrics.json`, `data/pilot-evaluation-metrics/pilot-evaluation-summary.json`, and `data/pilot-evaluation-metrics/pilot-evaluation-metrics.csv`.


## Pilot Observation Analysis

Analyze a filled pilot rehearsal observation workbook:

```bash
npm run pilot:observation-analysis
```

Generate observation-analysis artifacts after session preparation with:

```bash
npm run pilot:observation-ready
```

The observation analysis layer writes `data/pilot-observation-analysis/pilot-observation-metrics.json`, `data/pilot-observation-analysis/pilot-observation-decision.json`, and `data/pilot-observation-analysis/pilot-observation-rows.csv`.


## Pilot Participant Feedback

Analyze structured participant feedback after the observed pilot rehearsal:

```bash
npm run pilot:participant-feedback
```

Generate feedback-analysis artifacts after observation readiness with:

```bash
npm run pilot:feedback-ready
```

The participant feedback layer writes `data/pilot-participant-feedback/pilot-participant-feedback-metrics.json`, `data/pilot-participant-feedback/pilot-participant-feedback-decision.json`, and `data/pilot-participant-feedback/pilot-participant-feedback-rows.csv`.


## Pilot Empirical Synthesis

Synthesize technical readiness, observation analysis, and participant feedback into one empirical pilot interpretation layer:

```bash
npm run pilot:empirical-synthesis
```

Generate full empirical-ready artifacts with:

```bash
npm run pilot:empirical-ready
```

The empirical synthesis layer writes `data/pilot-empirical-synthesis/pilot-empirical-synthesis.json`, `data/pilot-empirical-synthesis/pilot-empirical-synthesis-decision.json`, and `data/pilot-empirical-synthesis/pilot-empirical-synthesis.csv`.


## Pilot Findings Report

Generate a structured pilot findings report from the empirical synthesis:

```bash
npm run pilot:findings-report
```

Generate full findings-ready artifacts with:

```bash
npm run pilot:findings-ready
```

The findings layer writes `data/pilot-findings-report/pilot-findings-report.json`, `data/pilot-findings-report/pilot-findings-report.md`, and `data/pilot-findings-report/pilot-findings-claims.csv`.


## Pilot Baseline Comparison

Compare SODPUB pilot findings against baseline publishing observations:

```bash
npm run pilot:baseline-comparison
```

Generate findings and baseline-comparison artifacts with:

```bash
npm run pilot:baseline-ready
```

The baseline comparison layer writes `data/pilot-baseline-comparison/pilot-baseline-comparison.json`, `data/pilot-baseline-comparison/pilot-baseline-comparison-decision.json`, `data/pilot-baseline-comparison/pilot-baseline-comparison.csv`, and `data/pilot-baseline-comparison/pilot-baseline-observations-template.json`.


## Pilot Study Dossier

Generate a paper-oriented pilot study dossier from findings and baseline comparison outputs:

```bash
npm run pilot:study-dossier
```

Generate full study-ready artifacts with:

```bash
npm run pilot:study-ready
```

The study dossier layer writes `data/pilot-study-dossier/pilot-study-dossier.json`, `data/pilot-study-dossier/pilot-study-dossier-decision.json`, `data/pilot-study-dossier/pilot-study-dossier.md`, and `data/pilot-study-dossier/pilot-study-dossier-metrics.csv`.


## Pilot Manuscript Package

Generate a manuscript-oriented draft package from the pilot study dossier:

```bash
npm run pilot:manuscript-package
```

Generate full manuscript-ready artifacts with:

```bash
npm run pilot:manuscript-ready
```

The manuscript package layer writes `data/pilot-manuscript-package/pilot-manuscript-package.json`, `data/pilot-manuscript-package/pilot-manuscript-package-decision.json`, `data/pilot-manuscript-package/pilot-manuscript-package.md`, and `data/pilot-manuscript-package/pilot-manuscript-sections.csv`.


## Pilot Conference Submission Package

Generate a conference-oriented submission scaffold from the pilot manuscript package:

```bash
npm run pilot:conference-submission-package
```

Generate full conference-ready artifacts with:

```bash
npm run pilot:conference-ready
```

The conference submission layer writes `data/pilot-conference-submission-package/pilot-conference-submission-package.json`, `data/pilot-conference-submission-package/pilot-conference-submission-package-decision.json`, `data/pilot-conference-submission-package/pilot-conference-submission-package.md`, and `data/pilot-conference-submission-package/pilot-conference-reviewer-checklist.csv`.


## Pilot Camera-Ready Package

Generate a camera-ready preparation package from the pilot conference submission package:

```bash
npm run pilot:camera-ready-package
```

Generate full camera-ready artifacts with:

```bash
npm run pilot:camera-ready
```

The camera-ready layer writes `data/pilot-camera-ready-package/pilot-camera-ready-package.json`, `data/pilot-camera-ready-package/pilot-camera-ready-package-decision.json`, `data/pilot-camera-ready-package/pilot-camera-ready-package.md`, and `data/pilot-camera-ready-package/pilot-camera-ready-checklist.csv`.


## Pilot Release Archive Package

Generate a release archive manifest from camera-ready and evaluation artifacts:

```bash
npm run pilot:release-archive-package
```

Generate full archive-ready artifacts with:

```bash
npm run pilot:archive-ready
```

The release archive layer writes `data/pilot-release-archive-package/pilot-release-archive-package.json`, `data/pilot-release-archive-package/pilot-release-archive-package-decision.json`, `data/pilot-release-archive-package/pilot-release-archive-package.md`, and `data/pilot-release-archive-package/pilot-release-archive-manifest.csv`.


## Pilot Repository Release Package

Generate repository release notes, citation metadata, Zenodo metadata, and a release checklist from the archive package:

```bash
npm run pilot:repository-release-package
```

Generate full repository-ready artifacts with:

```bash
npm run pilot:repository-ready
```

The repository release layer writes `data/pilot-repository-release-package/pilot-repository-release-package.json`, `data/pilot-repository-release-package/pilot-repository-release-package-decision.json`, `data/pilot-repository-release-package/pilot-repository-release-notes.md`, and `data/pilot-repository-release-package/pilot-repository-release-checklist.csv`.


## Pilot DOI Deposit Package

Generate DOI/Zenodo deposit metadata, citation scaffolds, and a deposit checklist from the repository release package:

```bash
npm run pilot:doi-deposit-package
```

Generate full DOI-ready artifacts with:

```bash
npm run pilot:doi-ready
```

The DOI deposit layer writes `data/pilot-doi-deposit-package/pilot-doi-deposit-package.json`, `data/pilot-doi-deposit-package/pilot-doi-deposit-package-decision.json`, `data/pilot-doi-deposit-package/pilot-doi-deposit-package.md`, and `data/pilot-doi-deposit-package/pilot-doi-deposit-checklist.csv`.


## Pilot Preservation Package

Generate long-term preservation, FAIR, fixity, retention, and access planning artifacts from the DOI deposit package:

```bash
npm run pilot:preservation-package
```

Generate full preservation-ready artifacts with:

```bash
npm run pilot:preservation-ready
```

The preservation layer writes `data/pilot-preservation-package/pilot-preservation-package.json`, `data/pilot-preservation-package/pilot-preservation-package-decision.json`, `data/pilot-preservation-package/pilot-preservation-package.md`, and `data/pilot-preservation-package/pilot-preservation-checklist.csv`.


## Pilot Maintenance Package

Generate post-release maintenance, fixity, update, access, and escalation planning artifacts from the preservation package:

```bash
npm run pilot:maintenance-package
```

Generate full maintenance-ready artifacts with:

```bash
npm run pilot:maintenance-ready
```

The maintenance layer writes `data/pilot-maintenance-package/pilot-maintenance-package.json`, `data/pilot-maintenance-package/pilot-maintenance-package-decision.json`, `data/pilot-maintenance-package/pilot-maintenance-package.md`, and `data/pilot-maintenance-package/pilot-maintenance-schedule.csv`.


## Pilot Stewardship Review Package

Generate a periodic stewardship review package from the maintenance package:

```bash
npm run pilot:stewardship-review-package
```

Generate full stewardship-ready artifacts with:

```bash
npm run pilot:stewardship-ready
```

The stewardship review layer writes `data/pilot-stewardship-review-package/pilot-stewardship-review-package.json`, `data/pilot-stewardship-review-package/pilot-stewardship-review-package-decision.json`, `data/pilot-stewardship-review-package/pilot-stewardship-review-package.md`, and `data/pilot-stewardship-review-package/pilot-stewardship-review-register.csv`.


## Pilot Governance Handover Package

Generate governance handover, role assignment, review calendar, runbook, and dashboard artifacts from the stewardship review package:

```bash
npm run pilot:governance-handover-package
```

Generate full governance-ready artifacts with:

```bash
npm run pilot:governance-ready
```

The governance handover layer writes `data/pilot-governance-handover-package/pilot-governance-handover-package.json`, `data/pilot-governance-handover-package/pilot-governance-handover-package-decision.json`, `data/pilot-governance-handover-package/pilot-governance-handover-package.md`, and `data/pilot-governance-handover-package/pilot-governance-handover-register.csv`.


## Pilot Operational Launch Package

Generate operational launch, owner assignment, kickoff agenda, and first 90-day planning artifacts from the governance handover package:

```bash
npm run pilot:operational-launch-package
```

Generate full operational-ready artifacts with:

```bash
npm run pilot:operational-ready
```

The operational launch layer writes `data/pilot-operational-launch-package/pilot-operational-launch-package.json`, `data/pilot-operational-launch-package/pilot-operational-launch-package-decision.json`, `data/pilot-operational-launch-package/pilot-operational-launch-package.md`, and `data/pilot-operational-launch-package/pilot-operational-launch-register.csv`.


## Pilot System Consolidation Package

Generate a simplified architecture overview, mark the core pipeline, group scripts, separate Research Core from Operational Support, create a full-system readiness report, and audit dead or redundant artifacts:

```bash
npm run pilot:system-consolidation-package
```

Generate the canonical consolidated system outputs with:

```bash
npm run pilot:system-consolidated
```

The consolidation layer writes `data/pilot-system-consolidation-package/pilot-system-consolidation-package.json`, `data/pilot-system-consolidation-package/pilot-system-consolidation-package-decision.json`, `data/pilot-system-consolidation-package/pilot-system-simplified-architecture.md`, `data/pilot-system-consolidation-package/pilot-system-full-readiness-report.md`, `data/pilot-system-consolidation-package/pilot-system-script-groups.csv`, and `data/pilot-system-consolidation-package/pilot-system-artifact-audit.csv`.


## Pilot Research Writing Package

Generate paper/dissertation-ready architecture narrative artifacts from the system consolidation package:

```bash
npm run pilot:research-writing-package
```

Generate writing-ready outputs with:

```bash
npm run pilot:writing-ready
```

The research writing layer writes `data/pilot-research-writing-package/pilot-research-writing-package.json`, `data/pilot-research-writing-package/pilot-research-writing-package-decision.json`, `data/pilot-research-writing-package/pilot-research-architecture-narrative.md`, `data/pilot-research-writing-package/pilot-paper-section-drafts.md`, `data/pilot-research-writing-package/pilot-contribution-boundary.csv`, and `data/pilot-research-writing-package/pilot-writing-checklist.csv`.


## Pilot Empirical Study Execution Package

Generate a real pilot-study execution package with run matrix, measurement template, task protocol, and analysis plan:

```bash
npm run pilot:empirical-study-execution-package
```

Generate empirical-execution-ready outputs with:

```bash
npm run pilot:empirical-execution-ready
```

The empirical execution layer writes `data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package.json`, `data/pilot-empirical-study-execution-package/pilot-empirical-study-execution-package-decision.json`, `data/pilot-empirical-study-execution-package/pilot-empirical-study-protocol.md`, `data/pilot-empirical-study-execution-package/pilot-study-run-matrix.csv`, `data/pilot-empirical-study-execution-package/pilot-measurement-template.csv`, and `data/pilot-empirical-study-execution-package/pilot-empirical-execution-checklist.csv`.


## Pilot Empirical Analysis Package

Generate an analysis-ready pilot evaluation structure with KPI definitions, comparison plan, missing-data rules, result table template, visualization plan, and validity-threat register:

```bash
npm run pilot:empirical-analysis-package
```

Generate empirical-analysis-ready outputs with:

```bash
npm run pilot:empirical-analysis-ready
```

The empirical analysis layer writes `data/pilot-empirical-analysis-package/pilot-empirical-analysis-package.json`, `data/pilot-empirical-analysis-package/pilot-empirical-analysis-package-decision.json`, `data/pilot-empirical-analysis-package/pilot-empirical-analysis-plan.md`, `data/pilot-empirical-analysis-package/pilot-empirical-kpi-definitions.csv`, `data/pilot-empirical-analysis-package/pilot-empirical-result-table-template.csv`, and `data/pilot-empirical-analysis-package/pilot-empirical-analysis-checklist.csv`.


## Pilot Empirical Results Computation Package

Validate filled measurement data and compute descriptive KPI summaries by publishing condition:

```bash
npm run pilot:empirical-results-computation-package
```

Generate empirical-results-ready outputs with:

```bash
npm run pilot:empirical-results-ready
```

The empirical results computation layer writes `data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package.json`, `data/pilot-empirical-results-computation-package/pilot-empirical-results-computation-package-decision.json`, `data/pilot-empirical-results-computation-package/pilot-empirical-condition-kpi-summary.csv`, `data/pilot-empirical-results-computation-package/pilot-empirical-results-interpretation-guard.md`, and `data/pilot-empirical-results-computation-package/pilot-empirical-results-data-quality-checklist.csv`.


## Pilot Empirical Results Reporting Package

Generate paper/dissertation-ready result reporting artifacts from computed KPI summaries:

```bash
npm run pilot:empirical-results-reporting-package
```

Generate empirical-reporting-ready outputs with:

```bash
npm run pilot:empirical-reporting-ready
```

The empirical results reporting layer writes `data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package.json`, `data/pilot-empirical-results-reporting-package/pilot-empirical-results-reporting-package-decision.json`, `data/pilot-empirical-results-reporting-package/pilot-empirical-results-report-draft.md`, `data/pilot-empirical-results-reporting-package/pilot-empirical-paper-result-table.csv`, `data/pilot-empirical-results-reporting-package/pilot-empirical-claims-guard.csv`, and `data/pilot-empirical-results-reporting-package/pilot-empirical-reporting-checklist.csv`.


## Pilot Empirical Data Publication Package

Prepare empirical measurement data, KPI summaries, report drafts, and claims guards for reproducible data publication:

```bash
npm run pilot:empirical-data-publication-package
```

Generate empirical-data-publication-ready outputs with:

```bash
npm run pilot:empirical-data-publication-ready
```

The empirical data publication layer writes `data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package.json`, `data/pilot-empirical-data-publication-package/pilot-empirical-data-publication-package-decision.json`, `data/pilot-empirical-data-publication-package/pilot-empirical-data-codebook.md`, `data/pilot-empirical-data-publication-package/pilot-empirical-replication-readme.md`, `data/pilot-empirical-data-publication-package/pilot-empirical-publication-manifest.csv`, and `data/pilot-empirical-data-publication-package/pilot-empirical-anonymization-checklist.csv`.


## Pilot Empirical Repository Deposit Package

Prepare empirical data publication artifacts for repository deposit with metadata, access plan, file inventory, and citation text:

```bash
npm run pilot:empirical-repository-deposit-package
```

Generate empirical-repository-deposit-ready outputs with:

```bash
npm run pilot:empirical-repository-deposit-ready
```

The repository deposit layer writes `data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package.json`, `data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-package-decision.json`, `data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-metadata.md`, `data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-access-plan.md`, `data/pilot-empirical-repository-deposit-package/pilot-empirical-deposit-file-inventory.csv`, and `data/pilot-empirical-repository-deposit-package/pilot-empirical-repository-deposit-checklist.csv`.


## Pilot Empirical Data Availability Package

Generate paper/dissertation-ready data availability statements, supplementary materials checklist, dataset citation snippets, and reviewer access note:

```bash
npm run pilot:empirical-data-availability-package
```

Generate empirical-data-availability-ready outputs with:

```bash
npm run pilot:empirical-data-availability-ready
```

The data availability layer writes `data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package.json`, `data/pilot-empirical-data-availability-package/pilot-empirical-data-availability-package-decision.json`, `data/pilot-empirical-data-availability-package/pilot-data-availability-statement.md`, `data/pilot-empirical-data-availability-package/pilot-dataset-citation-snippets.md`, `data/pilot-empirical-data-availability-package/pilot-reviewer-access-note.md`, `data/pilot-empirical-data-availability-package/pilot-supplementary-materials-checklist.csv`, and `data/pilot-empirical-data-availability-package/pilot-data-availability-checklist.csv`.


## Pilot Empirical Manuscript Integration Package

Generate paper/dissertation-ready manuscript inserts from empirical result reporting and data availability artifacts:

```bash
npm run pilot:empirical-manuscript-integration-package
```

Generate empirical-manuscript-ready outputs with:

```bash
npm run pilot:empirical-manuscript-ready
```

The empirical manuscript integration layer writes `data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package.json`, `data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-package-decision.json`, `data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-overview.md`, `data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-results-section.md`, `data/pilot-empirical-manuscript-integration-package/pilot-empirical-methods-data-availability-insert.md`, `data/pilot-empirical-manuscript-integration-package/pilot-empirical-tables-and-supplements-map.csv`, and `data/pilot-empirical-manuscript-integration-package/pilot-empirical-manuscript-integration-checklist.csv`.


## Pilot Empirical Submission Readiness Package

Generate venue-submission readiness artifacts from empirical manuscript integration outputs:

```bash
npm run pilot:empirical-submission-readiness-package
```

Generate empirical-submission-ready outputs with:

```bash
npm run pilot:empirical-submission-ready
```

The empirical submission readiness layer writes `data/pilot-empirical-submission-readiness-package/pilot-empirical-submission-readiness-package.json`, `data/pilot-empirical-submission-readiness-package/pilot-empirical-submission-readiness-package-decision.json`, `data/pilot-empirical-submission-readiness-package/pilot-submission-title-abstract-keywords.md`, `data/pilot-empirical-submission-readiness-package/pilot-submission-cover-letter-draft.md`, `data/pilot-empirical-submission-readiness-package/pilot-submission-readiness-report.md`, `data/pilot-empirical-submission-readiness-package/pilot-submission-artifact-manifest.csv`, `data/pilot-empirical-submission-readiness-package/pilot-submission-checklist.csv`, and `data/pilot-empirical-submission-readiness-package/pilot-submission-blinding-checklist.csv`.


## Pilot Empirical Final Submission Archive Package

Generate final submission archive preparation artifacts from empirical submission readiness outputs:

```bash
npm run pilot:empirical-final-submission-archive-package
```

Generate empirical-final-submission-ready outputs with:

```bash
npm run pilot:empirical-final-submission-ready
```

The final submission archive layer writes `data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package.json`, `data/pilot-empirical-final-submission-archive-package/pilot-empirical-final-submission-archive-package-decision.json`, `data/pilot-empirical-final-submission-archive-package/pilot-final-submission-archive-readme.md`, `data/pilot-empirical-final-submission-archive-package/pilot-final-submission-portal-metadata.md`, `data/pilot-empirical-final-submission-archive-package/pilot-final-submission-file-inventory.csv`, and `data/pilot-empirical-final-submission-archive-package/pilot-final-upload-checklist.csv`.


## Pilot Empirical Review Response Package

Generate review-response and camera-ready planning artifacts from the final submission archive package:

```bash
npm run pilot:empirical-review-response-package
```

Generate empirical-review-response-ready outputs with:

```bash
npm run pilot:empirical-review-response-ready
```

The review response layer writes `data/pilot-empirical-review-response-package/pilot-empirical-review-response-package.json`, `data/pilot-empirical-review-response-package/pilot-empirical-review-response-package-decision.json`, `data/pilot-empirical-review-response-package/pilot-response-to-reviewers-draft.md`, `data/pilot-empirical-review-response-package/pilot-reviewer-comment-matrix.csv`, `data/pilot-empirical-review-response-package/pilot-camera-ready-checklist.csv`, and `data/pilot-empirical-review-response-package/pilot-revision-risk-register.csv`.


## Pilot Empirical Camera-Ready Package

Generate camera-ready revision, DOI/repository, and supplement synchronization artifacts from the review response package:

```bash
npm run pilot:empirical-camera-ready-package
```

Generate empirical-camera-ready outputs with:

```bash
npm run pilot:empirical-camera-ready
```

The camera-ready layer writes `data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package.json`, `data/pilot-empirical-camera-ready-package/pilot-empirical-camera-ready-package-decision.json`, `data/pilot-empirical-camera-ready-package/pilot-camera-ready-overview.md`, `data/pilot-empirical-camera-ready-package/pilot-camera-ready-change-log.csv`, `data/pilot-empirical-camera-ready-package/pilot-camera-ready-doi-repository-checklist.csv`, `data/pilot-empirical-camera-ready-package/pilot-camera-ready-supplement-sync-checklist.csv`, and `data/pilot-empirical-camera-ready-package/pilot-camera-ready-readiness-checklist.csv`.


## Pilot Empirical Publication Release Package

Generate post-acceptance publication release artifacts from the camera-ready package:

```bash
npm run pilot:empirical-publication-release-package
```

Generate empirical-publication-release-ready outputs with:

```bash
npm run pilot:empirical-publication-release-ready
```

The publication release layer writes `data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package.json`, `data/pilot-empirical-publication-release-package/pilot-empirical-publication-release-package-decision.json`, `data/pilot-empirical-publication-release-package/pilot-publication-release-overview.md`, `data/pilot-empirical-publication-release-package/pilot-publication-release-notes-draft.md`, `data/pilot-empirical-publication-release-package/pilot-publication-release-plan.csv`, `data/pilot-empirical-publication-release-package/pilot-publication-identifier-register.csv`, `data/pilot-empirical-publication-release-package/pilot-public-artifact-sync.csv`, and `data/pilot-empirical-publication-release-package/pilot-publication-release-checklist.csv`.


## Pilot Empirical Post-Publication Monitoring Package

Generate post-publication monitoring artifacts from the publication release package:

```bash
npm run pilot:empirical-post-publication-monitoring-package
```

Generate empirical-post-publication-monitoring-ready outputs with:

```bash
npm run pilot:empirical-post-publication-monitoring-ready
```

The post-publication monitoring layer writes `data/pilot-empirical-post-publication-monitoring-package/pilot-empirical-post-publication-monitoring-package.json`, `data/pilot-empirical-post-publication-monitoring-package/pilot-empirical-post-publication-monitoring-package-decision.json`, `data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-overview.md`, `data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-plan.csv`, `data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-metrics-schema.csv`, `data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-dissemination-log.csv`, `data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-errata-correction-gate.csv`, and `data/pilot-empirical-post-publication-monitoring-package/pilot-post-publication-monitoring-checklist.csv`.


## Pilot Empirical Impact Evidence Package

Generate impact evidence observation artifacts from the post-publication monitoring package:

```bash
npm run pilot:empirical-impact-evidence-package
```

Generate empirical-impact-evidence-ready outputs with:

```bash
npm run pilot:empirical-impact-evidence-ready
```

The impact evidence layer writes `data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package.json`, `data/pilot-empirical-impact-evidence-package/pilot-empirical-impact-evidence-package-decision.json`, `data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-overview.md`, `data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-classes.csv`, `data/pilot-empirical-impact-evidence-package/pilot-impact-observation-register-template.csv`, `data/pilot-empirical-impact-evidence-package/pilot-impact-narrative-guard.csv`, and `data/pilot-empirical-impact-evidence-package/pilot-impact-evidence-checklist.csv`.


## Pilot Empirical Impact Report Package

Generate conservative impact report artifacts from the impact evidence package:

```bash
npm run pilot:empirical-impact-report-package
```

Generate empirical-impact-report-ready outputs with:

```bash
npm run pilot:empirical-impact-report-ready
```

The impact report layer writes `data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package.json`, `data/pilot-empirical-impact-report-package/pilot-empirical-impact-report-package-decision.json`, `data/pilot-empirical-impact-report-package/pilot-impact-report-draft.md`, `data/pilot-empirical-impact-report-package/pilot-impact-summary-table-template.csv`, `data/pilot-empirical-impact-report-package/pilot-impact-report-claim-limits.csv`, `data/pilot-empirical-impact-report-package/pilot-impact-dissemination-text-blocks.csv`, and `data/pilot-empirical-impact-report-package/pilot-impact-report-checklist.csv`.


## Pilot Empirical Long-Term Stewardship Package

Generate long-term stewardship artifacts from the impact report package:

```bash
npm run pilot:empirical-long-term-stewardship-package
```

Generate empirical-long-term-stewardship-ready outputs with:

```bash
npm run pilot:empirical-long-term-stewardship-ready
```

The long-term stewardship layer writes `data/pilot-empirical-long-term-stewardship-package/pilot-empirical-long-term-stewardship-package.json`, `data/pilot-empirical-long-term-stewardship-package/pilot-empirical-long-term-stewardship-package-decision.json`, `data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-overview.md`, `data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-schedule.csv`, `data/pilot-empirical-long-term-stewardship-package/pilot-long-term-preservation-checklist.csv`, `data/pilot-empirical-long-term-stewardship-package/pilot-long-term-rerun-plan.csv`, `data/pilot-empirical-long-term-stewardship-package/pilot-long-term-maintenance-decision-log.csv`, and `data/pilot-empirical-long-term-stewardship-package/pilot-long-term-stewardship-checklist.csv`.


## Full-System Architecture & Readiness Consolidation

Generate a top-level system readiness and architecture consolidation report:

```bash
npm run system:full-readiness-report
```

Run build, doctor, and full-system readiness in one command:

```bash
npm run system:architecture-consolidation
```

The consolidation layer writes `data/full-system-readiness-report/full-system-readiness-report.json`, `data/full-system-readiness-report/full-system-readiness-decision.json`, `data/full-system-readiness-report/full-system-readiness-report.md`, `data/full-system-readiness-report/architecture-layer-map.csv`, `data/full-system-readiness-report/research-core-vs-operational-support.csv`, `data/full-system-readiness-report/script-inventory-grouped.csv`, `data/full-system-readiness-report/artifact-redundancy-candidates.csv`, `data/full-system-readiness-report/dead-or-support-only-artifacts.csv`, and `data/full-system-readiness-report/minimal-research-pipeline.md`.


## Architecture Narrative Package

Generate paper- and dissertation-ready architecture narrative artifacts from the full-system readiness report:

```bash
npm run system:architecture-narrative-package
```

Run consolidation and narrative generation together:

```bash
npm run system:architecture-narrative-ready
```

The architecture narrative layer writes `data/architecture-narrative-package/architecture-narrative-package.json`, `data/architecture-narrative-package/architecture-narrative-decision.json`, `data/architecture-narrative-package/architecture-narrative.md`, `data/architecture-narrative-package/architecture-layer-diagram.mmd`, `data/architecture-narrative-package/methods-text-blocks.md`, `data/architecture-narrative-package/operational-support-appendix.md`, `data/architecture-narrative-package/architecture-narrative-sections.csv`, `data/architecture-narrative-package/architecture-figure-captions.csv`, `data/architecture-narrative-package/reviewer-explanation-blocks.csv`, and `data/architecture-narrative-package/architecture-narrative-checklist.csv`.


## Research Core Extraction Package

Generate a paper- and dissertation-facing Research Core extraction from the architecture narrative package:

```bash
npm run system:research-core-extraction-package
```

Run consolidation, architecture narrative, and research core extraction together:

```bash
npm run system:research-core-ready
```

The research core extraction layer writes `data/research-core-extraction-package/research-core-extraction-package.json`, `data/research-core-extraction-package/research-core-extraction-decision.json`, `data/research-core-extraction-package/research-core-extraction.md`, `data/research-core-extraction-package/research-core-script-set.csv`, `data/research-core-extraction-package/research-core-artifact-set.csv`, `data/research-core-extraction-package/operational-support-boundary.csv`, `data/research-core-extraction-package/dissertation-architecture-table.csv`, and `data/research-core-extraction-package/research-core-extraction-checklist.csv`.


## Research Core Distribution Package

Generate a compact Research Core distribution bundle from the Research Core extraction package:

```bash
npm run system:research-core-distribution-package
```

Run consolidation, architecture narrative, Research Core extraction, and distribution packaging together:

```bash
npm run system:research-core-distribution-ready
```

The distribution layer writes `data/research-core-distribution-package/research-core-distribution-package.json`, `data/research-core-distribution-package/research-core-distribution-decision.json`, `data/research-core-distribution-package/research-core-bundle-readme.md`, `data/research-core-distribution-package/research-core-operational-support-boundary.md`, `data/research-core-distribution-package/research-core-distribution-manifest.csv`, `data/research-core-distribution-package/research-core-architecture-table.csv`, `data/research-core-distribution-package/research-core-reproducibility-commands.csv`, and `data/research-core-distribution-package/research-core-distribution-checklist.csv`.


## Research Core Reviewer Handoff Package

Generate a reviewer-facing handoff package from the Research Core distribution bundle:

```bash
npm run system:research-core-reviewer-handoff-package
```

Run consolidation, narrative, extraction, distribution, and reviewer handoff together:

```bash
npm run system:research-core-reviewer-handoff-ready
```

The reviewer handoff layer writes `data/research-core-reviewer-handoff-package/research-core-reviewer-handoff-package.json`, `data/research-core-reviewer-handoff-package/research-core-reviewer-handoff-decision.json`, `data/research-core-reviewer-handoff-package/reviewer-handoff-readme.md`, `data/research-core-reviewer-handoff-package/reviewer-reproducibility-protocol.md`, `data/research-core-reviewer-handoff-package/reviewer-scope-guard.md`, `data/research-core-reviewer-handoff-package/reviewer-file-index.csv`, `data/research-core-reviewer-handoff-package/reviewer-command-checklist.csv`, `data/research-core-reviewer-handoff-package/reviewer-evidence-map.csv`, and `data/research-core-reviewer-handoff-package/reviewer-handoff-checklist.csv`.


## Research Core Release Capsule Package

Generate a shareable release capsule from the Research Core reviewer handoff package:

```bash
npm run system:research-core-release-capsule-package
```

Run consolidation, narrative, extraction, distribution, reviewer handoff, and release capsule together:

```bash
npm run system:research-core-release-capsule-ready
```

The release capsule layer writes `data/research-core-release-capsule-package/research-core-release-capsule-package.json`, `data/research-core-release-capsule-package/research-core-release-capsule-decision.json`, `data/research-core-release-capsule-package/research-core-release-capsule-readme.md`, `data/research-core-release-capsule-package/research-core-release-capsule-reviewer-index.md`, `data/research-core-release-capsule-package/research-core-release-capsule-citation-note.md`, `data/research-core-release-capsule-package/research-core-release-capsule-manifest.csv`, `data/research-core-release-capsule-package/research-core-release-capsule-integrity-list.csv`, and `data/research-core-release-capsule-package/research-core-release-capsule-sharing-checklist.csv`.


## Research Core Traceability Matrix Package

Generate a reviewer-facing traceability matrix from the Research Core release capsule:

```bash
npm run system:research-core-traceability-matrix-package
```

Run consolidation, narrative, extraction, distribution, reviewer handoff, release capsule, and traceability matrix together:

```bash
npm run system:research-core-traceability-ready
```

The traceability layer writes `data/research-core-traceability-matrix-package/research-core-traceability-matrix-package.json`, `data/research-core-traceability-matrix-package/research-core-traceability-matrix-decision.json`, `data/research-core-traceability-matrix-package/research-core-release-capsule-audit-summary.md`, `data/research-core-traceability-matrix-package/research-core-claim-traceability-matrix.csv`, `data/research-core-traceability-matrix-package/research-core-command-evidence-traceability.csv`, `data/research-core-traceability-matrix-package/research-core-artifact-provenance-chain.csv`, and `data/research-core-traceability-matrix-package/research-core-traceability-checklist.csv`.


## Research Core Audit Report Package

Generate a final reviewer-facing audit report from the Research Core traceability matrix package:

```bash
npm run system:research-core-audit-report-package
```

Run the full Research Core audit chain together:

```bash
npm run system:research-core-audit-ready
```

The audit report layer writes `data/research-core-audit-report-package/research-core-audit-report-package.json`, `data/research-core-audit-report-package/research-core-audit-report-decision.json`, `data/research-core-audit-report-package/research-core-audit-report.md`, `data/research-core-audit-report-package/research-core-audit-one-pager.md`, `data/research-core-audit-report-package/research-core-audit-findings.csv`, `data/research-core-audit-report-package/research-core-evidence-gap-register.csv`, `data/research-core-audit-report-package/research-core-reviewer-question-audit.csv`, and `data/research-core-audit-report-package/research-core-audit-checklist.csv`.


## Research Core Final Review Package

Generate a final human sign-off preparation package from the Research Core audit report:

```bash
npm run system:research-core-final-review-package
```

Run the full Research Core audit and final-review chain together:

```bash
npm run system:research-core-final-review-ready
```

The final review layer writes `data/research-core-final-review-package/research-core-final-review-package.json`, `data/research-core-final-review-package/research-core-final-review-decision.json`, `data/research-core-final-review-package/research-core-final-review-report.md`, `data/research-core-final-review-package/research-core-release-readiness-summary.md`, `data/research-core-final-review-package/research-core-final-review-items.csv`, `data/research-core-final-review-package/research-core-gap-resolution-plan.csv`, and `data/research-core-final-review-package/research-core-final-signoff-checklist.csv`.


## Research Core Architecture Freeze Package

Generate the architecture freeze and cleanup package from the final review and full-system readiness reports:

```bash
npm run system:research-core-architecture-freeze-package
```

Run the complete Research Core final-review chain and freeze package together:

```bash
npm run system:research-core-architecture-freeze-ready
```

The freeze layer writes `data/research-core-architecture-freeze-package/research-core-architecture-freeze-package.json`, `data/research-core-architecture-freeze-package/research-core-architecture-freeze-decision.json`, `data/research-core-architecture-freeze-package/research-core-architecture-freeze.md`, `data/research-core-architecture-freeze-package/REVIEWER_START_HERE.md`, `data/research-core-architecture-freeze-package/research-core-release-readiness-freeze-summary.md`, `data/research-core-architecture-freeze-package/research-core-freeze-decisions.csv`, `data/research-core-architecture-freeze-package/research-core-frozen-pipeline.csv`, `data/research-core-architecture-freeze-package/research-core-cleanup-plan.csv`, `data/research-core-architecture-freeze-package/research-core-paper-scope-guard.csv`, `data/research-core-architecture-freeze-package/research-core-empirical-next-steps.csv`, and `data/research-core-architecture-freeze-package/research-core-architecture-freeze-checklist.csv`.

After this package is ready, avoid adding further architecture meta-layers until real pilot runs, real datasets, and real evaluation evidence are available.


## Frontend UX and User Statistics

SODPUB 1.141.0 adds a redesigned frontend and optional PostgreSQL interaction tracking.

### API documentation

```bash
npm run api:openapi
```

Runtime endpoints:

```text
GET /api/docs/openapi.json
GET /api/docs/swagger
GET /api/docs/postman.json
```

### Frontend user statistics

The frontend records anonymous interaction events against:

```text
POST /api/user-statistics/events
GET /api/user-statistics/schema
```

The PostgreSQL init script is:

```text
infra/db/004_frontend_user_statistics.sql
```

The table is:

```text
sodpub_frontend_user_statistics
```

It stores session id, event name, event category, route, clicked element, duration, viewport, mobile/tablet/desktop classification, optional job id, user agent, click coordinates, metadata, and server timestamp.

### Frontend beta workbench

The frontend is structured as a beta-ready publishing workbench with two user modes:

- **Open Data Steward mode** for non-technical operators, data stewards, user-study participants, and portal staff who need to inspect a dataset, understand quality and privacy status, approve changes, and prepare publication.
- **Expert mode** for researchers, reviewers, developers, and auditors who need access to the evidence package, before/after quality metrics, provenance timeline, semantic graph preview, readiness gates, research-core artifacts, and API documentation.

The Open Data Steward mode includes:

- publication approval signal with green/yellow/red release status
- guided approval wizard for dataset check, suggestion review, metadata check, privacy check, and publishing preparation
- portal publishing preview with title, description, publisher, license, tags, and download file
- non-technical review cards for proposed changes
- metadata and privacy summary cards
- completion card after a finished job
- user-study task card for structured evaluation scenarios
- direct report and evidence-package actions

The Expert mode includes:

- evidence package explorer grouped by dataset, metadata, quality, provenance, graph, and operations artifacts
- before/after quality view
- provenance workflow timeline
- semantic graph preview
- readiness dashboard
- research/dissertation artifact overview
- Swagger/OpenAPI/Postman/CLI documentation entry points

### Frontend design

The frontend now uses:

- SODPUB brand palette with `#0B1020`, `#121A2B`, `#FF7A18`, `#FFB457`, `#2563EB`, `#60A5FA`, `#FFFFFF`, and `#A8B3CF`
- SODPUB logo assets in `apps/frontend/public/brand`
- glass card surfaces with restrained shadows
- Sora headings, Inter body text, and JetBrains Mono technical labels
- dark/light mode toggle
- German/English i18n with flag-only language toggle
- large accessible drag-and-drop upload box
- lazy-loaded insight panels
- loading animation
- process progress indicator
- local guided-tour videos in `apps/frontend/public/tutorials`
- toast-based micro-interactions after important actions
- visible keyboard focus and reduced-motion support

The Swagger UI at `GET /api/docs/swagger` uses the same SODPUB visual identity and links to OpenAPI JSON, Postman, and the documentation index.

### Recommended reviewer entry point

```text
data/research-core-architecture-freeze-package/REVIEWER_START_HERE.md
```
