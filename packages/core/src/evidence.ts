import {createDatasetEvidenceReadme} from './datasetEvidenceReadme.js';
import {evidenceArtifactMap,datasetEvidenceScope} from './evidenceArtifactPaths.js';
import {DATASET_EVIDENCE_SCHEMA,type EvidenceProfileId} from './evidenceProfile.js';
import path from "node:path";
import { readdir, readFile } from "node:fs/promises";
import { writeArtifactFile as writeFile } from './pipeline/artifactWrites.js';
import { createHash } from "node:crypto";
import { ChangeSuggestion, DatasetProfile, PreCheckResult, QualityReport, RunLogEntry, ValidationResult } from "./types.js";
import { safeJsonWrite } from "./fs.js";
import { rdf, resource, serializeTurtle, term } from "./rdf.js";

const escapeTurtle = (value: string) => value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
const escapeCypher = (value: string) => value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

export type EvidenceInput = {
  evidenceProfile?:EvidenceProfileId;
  jobId: string;
  title: string;
  description: string;
  originalFileName?: string;
  preCheckBefore: PreCheckResult;
  preCheckAfter: PreCheckResult;
  profileBefore: DatasetProfile;
  profileAfter: DatasetProfile;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationBefore: ValidationResult;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
  runLog: RunLogEntry[];
  preparationProtocol?: 'sodpub-preparation-stages-1';
  completionProtocol?: 'sodpub-completion-stages-1';
  writerProtocol?: 'sodpub-evidence-writers-1';
};

const preparationArtifacts = (protocol?: string): Record<string, string> => protocol === 'sodpub-preparation-stages-1' ? {
  preparationStageReceipts: 'provenance/preparation-stages/state.json',
  preparationPrecheckSnapshot: 'provenance/preparation-stages/precheck.json',
  preparationProfileSnapshot: 'provenance/preparation-stages/profile.json',
  preparationValidationSnapshot: 'provenance/preparation-stages/validation.json'
} : {};

export const createDatasetManifest = (input: EvidenceInput) => {
  const acceptedChanges = input.reviewedSuggestions.filter((item) => item.accepted);
  const rejectedChanges = input.reviewedSuggestions.filter((item) => !item.accepted);
  return {
    schemaVersion: input.evidenceProfile==='dataset'?DATASET_EVIDENCE_SCHEMA:"sodpub-evidence-package-1.140.0",
    ...(input.evidenceProfile==='dataset'?{evidenceProfile:datasetEvidenceScope()}:{}),
    ...(input.validationAfter.semanticValidation?.status === "completed" ? { semanticValidationProfile: input.validationAfter.semanticValidation.profile } : {}),
    generatedAt: new Date().toISOString(),
    job: {
      jobId: input.jobId,
      title: input.title,
      description: input.description,
      originalFileName: input.originalFileName ?? "dataset.csv"
    },
    artifacts: evidenceArtifactMap(input.evidenceProfile, {
      ...preparationArtifacts(input.preparationProtocol),
      ...(input.writerProtocol === 'sodpub-evidence-writers-1' ? { writerCheckpointSummary: 'provenance/writer-checkpoints.json' } : {}),
      ...(input.completionProtocol === 'sodpub-completion-stages-1' ? {
        completionStageReceipts: 'provenance/completion-stages/state.json',
        completionImprovementSnapshot: 'provenance/completion-stages/improve.json',
        completionMetadataSnapshot: 'provenance/completion-stages/metadata.json',
        completionProvenanceSnapshot: 'provenance/completion-stages/provenance.json'
      } : {})
    }, (input.validationAfter.semanticValidation?.status === "completed" ? {
        shaclValidation: "validation/shacl-validation.json",
        shaclShapes: "validation/shacl-shapes.ttl"
      } : {})),
    technicalProfile: {
      before: {
        rowCount: input.preCheckBefore.rowCount,
        columnCount: input.preCheckBefore.columnCount,
        malformedRowCount: input.preCheckBefore.malformedRowCount,
        delimiter: input.preCheckBefore.delimiter,
        encoding: input.preCheckBefore.encoding
      },
      after: {
        rowCount: input.preCheckAfter.rowCount,
        columnCount: input.preCheckAfter.columnCount,
        malformedRowCount: input.preCheckAfter.malformedRowCount,
        delimiter: input.preCheckAfter.delimiter,
        encoding: input.preCheckAfter.encoding
      }
    },
    quality: {
      before: input.qualityBefore,
      after: input.qualityAfter,
      delta: Number((input.qualityAfter.overall - input.qualityBefore.overall).toFixed(3))
    },
    validation: {
      before: input.validationBefore,
      after: input.validationAfter
    },
    review: {
      suggestionsTotal: input.reviewedSuggestions.length,
      acceptedChanges: acceptedChanges.length,
      rejectedChanges: rejectedChanges.length
    }
  };
};

export const createDataDictionary = (profile: DatasetProfile) => ({
  generatedAt: new Date().toISOString(),
  rowCount: profile.rowCount,
  columnCount: profile.columnCount,
  columns: profile.columns.map((column) => ({
    name: column.normalizedName,
    sourceTitle: column.name,
    inferredDatatype: column.datatype,
    nonEmptyCount: column.nonEmptyCount,
    missingCount: column.missingCount,
    distinctCount: column.distinctCount,
    examples: column.examples
  }))
});

export const createQualityRdf = (input: EvidenceInput) => {
  const dataset = resource("dataset", input.jobId);
  const dqv = (local: string) => rdf.namedNode("http://www.w3.org/ns/dqv#" + local);
  const quads = [rdf.quad(dataset, term("rdf", "type"), term("dcat", "Dataset"))];
  for (const [phase, quality] of [["before", input.qualityBefore], ["after", input.qualityAfter]] as const) {
    const measurement = resource("quality", input.jobId, "/" + phase);
    quads.push(rdf.quad(dataset, dqv("hasQualityMeasurement"), measurement), rdf.quad(measurement, term("rdf", "type"), dqv("QualityMeasurement")), rdf.quad(measurement, term("sodpub", "phase"), rdf.literal(phase)));
    for (const dimension of ["overall", "technical", "completeness", "consistency", "metadata"] as const) {
      quads.push(rdf.quad(measurement, term("sodpub", dimension + "Quality"), rdf.literal(String(quality[dimension]), term("xsd", "double"))));
    }
    quads.push(rdf.quad(measurement, term("sodpub", "methodologyVersion"), rdf.literal(quality.measurement?.version ?? "legacy-unversioned")));
    if (typeof quality.metrics.dataQuality === "number") quads.push(rdf.quad(measurement, term("sodpub", "dataQuality"), rdf.literal(String(quality.metrics.dataQuality), term("xsd", "double"))));
  }
  quads.push(rdf.quad(resource("quality", input.jobId, "/after"), term("sodpub", "qualityDelta"), rdf.literal(String(Number((input.qualityAfter.overall - input.qualityBefore.overall).toFixed(3))), term("xsd", "double"))));
  return serializeTurtle(quads);
};

export const createDatasetJsonLd = (input: EvidenceInput) => ({
  "@context": {
    dcat: "http://www.w3.org/ns/dcat#",
    dcterms: "http://purl.org/dc/terms/",
    prov: "http://www.w3.org/ns/prov#",
    sodpub: "https://example.org/sodpub/ontology#"
  },
  "@id": `https://example.org/sodpub/dataset/${input.jobId}`,
  "@type": "dcat:Dataset",
  "dcterms:title": input.title,
  "dcterms:description": input.description,
  "dcterms:identifier": input.jobId,
  "prov:wasGeneratedBy": {
    "@id": `https://example.org/sodpub/run/${input.jobId}`
  },
  "sodpub:qualityBefore": input.qualityBefore.overall,
  "sodpub:qualityAfter": input.qualityAfter.overall,
  "dcat:distribution": [
    {
      "@id": `https://example.org/sodpub/distribution/${input.jobId}/csv`,
      "@type": "dcat:Distribution",
      "dcat:downloadURL": "improved/dataset_improved.csv",
      "dcat:mediaType": "text/csv"
    }
  ]
});

export const createNeo4jCypher = (input: EvidenceInput) => {
  const accepted = input.reviewedSuggestions.filter((item) => item.accepted).slice(0, 500);
  const statements = [
    "CREATE CONSTRAINT sodpub_job_id IF NOT EXISTS FOR (j:SodpubJob) REQUIRE j.jobId IS UNIQUE;",
    "CREATE CONSTRAINT sodpub_dataset_id IF NOT EXISTS FOR (d:Dataset) REQUIRE d.datasetId IS UNIQUE;",
    `MERGE (j:SodpubJob {jobId: '${escapeCypher(input.jobId)}'}) SET j.title = '${escapeCypher(input.title)}', j.generatedAt = datetime();`,
    `MERGE (d:Dataset {datasetId: '${escapeCypher(input.jobId)}'}) SET d.title = '${escapeCypher(input.title)}', d.description = '${escapeCypher(input.description)}';`,
    `MERGE (j)-[:PRODUCED]->(d);`,
    `MERGE (qb:QualitySnapshot {id: '${escapeCypher(input.jobId)}-before'}) SET qb.phase = 'before', qb.overall = ${input.qualityBefore.overall};`,
    `MERGE (qa:QualitySnapshot {id: '${escapeCypher(input.jobId)}-after'}) SET qa.phase = 'after', qa.overall = ${input.qualityAfter.overall};`,
    `MERGE (d)-[:HAS_QUALITY]->(qb);`,
    `MERGE (d)-[:HAS_QUALITY]->(qa);`
  ];
  input.profileAfter.columns.forEach((column, index) => {
    statements.push(`MERGE (c:Column {id: '${escapeCypher(input.jobId)}-${index}'}) SET c.name = '${escapeCypher(column.normalizedName)}', c.sourceTitle = '${escapeCypher(column.name)}', c.datatype = '${escapeCypher(column.datatype)}', c.missingCount = ${column.missingCount}, c.distinctCount = ${column.distinctCount};`);
    statements.push(`MATCH (d:Dataset {datasetId: '${escapeCypher(input.jobId)}'}), (c:Column {id: '${escapeCypher(input.jobId)}-${index}'}) MERGE (d)-[:HAS_COLUMN]->(c);`);
  });
  accepted.forEach((change) => {
    statements.push(`MERGE (r:Rule {name: '${escapeCypher(change.rule)}'});`);
    statements.push(`MERGE (ch:Change {id: '${escapeCypher(input.jobId)}-${escapeCypher(change.id)}'}) SET ch.column = '${escapeCypher(change.column)}', ch.oldValue = '${escapeCypher(change.oldValue)}', ch.newValue = '${escapeCypher(change.newValue)}', ch.confidence = ${change.confidence};`);
    statements.push(`MATCH (j:SodpubJob {jobId: '${escapeCypher(input.jobId)}'}), (ch:Change {id: '${escapeCypher(input.jobId)}-${escapeCypher(change.id)}'}), (r:Rule {name: '${escapeCypher(change.rule)}'}) MERGE (j)-[:APPLIED]->(ch) MERGE (ch)-[:USES_RULE]->(r);`);
  });
  return `${statements.join("\n")}\n`;
};

export const createProcessQualityGraph = (input: EvidenceInput) => {
  const accepted = input.reviewedSuggestions.filter((item) => item.accepted);
  return {
    nodes: [
      { id: `job:${input.jobId}`, label: "SodpubJob", properties: { title: input.title } },
      { id: `dataset:${input.jobId}`, label: "Dataset", properties: { title: input.title } },
      { id: `quality:${input.jobId}:before`, label: "QualitySnapshot", properties: input.qualityBefore },
      { id: `quality:${input.jobId}:after`, label: "QualitySnapshot", properties: input.qualityAfter },
      ...input.profileAfter.columns.map((column, index) => ({ id: `column:${input.jobId}:${index}`, label: "Column", properties: column })),
      ...accepted.slice(0, 500).map((change) => ({ id: `change:${input.jobId}:${change.id}`, label: "Change", properties: change }))
    ],
    edges: [
      { source: `job:${input.jobId}`, target: `dataset:${input.jobId}`, type: "PRODUCED" },
      { source: `dataset:${input.jobId}`, target: `quality:${input.jobId}:before`, type: "HAS_QUALITY" },
      { source: `dataset:${input.jobId}`, target: `quality:${input.jobId}:after`, type: "HAS_QUALITY" },
      ...input.profileAfter.columns.map((_column, index) => ({ source: `dataset:${input.jobId}`, target: `column:${input.jobId}:${index}`, type: "HAS_COLUMN" })),
      ...accepted.slice(0, 500).map((change) => ({ source: `job:${input.jobId}`, target: `change:${input.jobId}:${change.id}`, type: "APPLIED" }))
    ]
  };
};

export const createOutputReadme = (input: EvidenceInput) => input.evidenceProfile==='dataset'?createDatasetEvidenceReadme(input):`# SODPUB Evidence Package

## Dataset

- Job ID: ${input.jobId}
- Title: ${input.title}
- Original file: ${input.originalFileName ?? "dataset.csv"}
- Generated at: ${new Date().toISOString()}

## Quality Summary

| Metric | Before | After | Delta |
|---|---:|---:|---:|
| Overall | ${input.qualityBefore.overall} | ${input.qualityAfter.overall} | ${Number((input.qualityAfter.overall - input.qualityBefore.overall).toFixed(3))} |
| Technical | ${input.qualityBefore.technical} | ${input.qualityAfter.technical} | ${Number((input.qualityAfter.technical - input.qualityBefore.technical).toFixed(3))} |
| Completeness | ${input.qualityBefore.completeness} | ${input.qualityAfter.completeness} | ${Number((input.qualityAfter.completeness - input.qualityBefore.completeness).toFixed(3))} |
| Consistency | ${input.qualityBefore.consistency} | ${input.qualityAfter.consistency} | ${Number((input.qualityAfter.consistency - input.qualityBefore.consistency).toFixed(3))} |
| Metadata | ${input.qualityBefore.metadata} | ${input.qualityAfter.metadata} | ${Number((input.qualityAfter.metadata - input.qualityBefore.metadata).toFixed(3))} |

## Main Artifacts

- original/dataset.csv: unchanged uploaded source data
- improved/dataset_improved.csv: approved improved CSV file
- metadata/csvw-metadata.json: W3C CSVW table metadata
- metadata/dcat.ttl: DCAT dataset metadata in Turtle
- metadata/dcat-ap-de.ttl: German DCAT-AP.de-oriented metadata in Turtle
- provenance/prov-o.ttl: PROV-O workflow provenance
- provenance/changeset.json: accepted data and structure changes
- validation/shacl-report.ttl: SHACL-style validation report
- validation/quality.ttl: RDF quality measurements
- graph/neo4j-import.cypher: Neo4j import script for exploration
- validation/publishability-assessment.json: machine-readable publication readiness result
- metadata/datapackage.json: Frictionless Data Package preview for tabular reuse
- reproducibility/ro-crate-metadata.json: RO-Crate-oriented package metadata for research reuse
- provenance/workflow-trace.json: normalized workflow trace for process analysis
- evaluation/benchmark-protocol.json: empirical evaluation protocol and run summary
- evaluation/process-mining-event-log.json: normalized event log for workflow analysis
- evaluation/process-mining-event-log.xes: XES-style event log for process mining tools
- evaluation/rule-coverage-matrix.json: proposed, accepted, and rejected suggestions by rule
- evaluation/dataset-fingerprint.json: technical before/after dataset fingerprint
- evaluation/review-burden-estimate.json: heuristic review effort estimate
- schemas/evidence-manifest.schema.json: JSON Schema for the evidence manifest
- schemas/changeset.schema.json: JSON Schema for accepted changes
- schemas/quality-report.schema.json: JSON Schema for quality reports
- schemas/review-decision.schema.json: JSON Schema for API review decisions
- evidence/artifact-index.json: machine-readable index over all evidence artifacts
- evidence/completeness-matrix.json: completeness matrix across data, metadata, provenance, validation, and reuse
- governance/operator-action-list.json: actionable post-run tasks for data stewards
- connectors/ckan-upload-plan.json: ordered non-destructive CKAN publication plan
- provenance/review-decision-ledger.json: full ledger of proposed and final human review decisions
- provenance/review-summary.json: accepted, rejected, edited, and rationale coverage summary
- governance/manual-review-requirements.json: policy describing which transformation types require review
- validation/rdf-contract-validation.json: lightweight RDF contract check for DCAT, DCAT-AP.de, PROV-O, and SHACL artifacts
- validation/dcat-ap-de-field-coverage.json: lightweight field coverage report for DCAT-AP.de-oriented metadata
- orchestration/camunda-task-contract.json: explicit mapping from BPMN service tasks to SODPUB worker contracts
- orchestration/worker-binding-matrix.json: worker-to-task binding matrix for Camunda execution
- orchestration/bpmn-lint-report.json: lightweight lint report for BPMN task type coverage
- orchestration/camunda-deployment-plan.json: deployment plan for Camunda/Zeebe execution
- orchestration/workflow-state-machine.json: API and workflow state transition contract
- persistence/postgres-audit-contract.json: optional PostgreSQL audit schema and durability model
- persistence/api-endpoint-contract.json: machine-readable API endpoint contract
- persistence/storage-policy.json: storage and retention policy for generated artifacts
- persistence/audit-event-export.json: job-level audit event export for operational traceability
- object-storage/export-plan.json: S3-compatible export plan for evidence artifacts
- object-storage/retention-policy.json: retention and immutability policy for object storage mirrors
- object-storage/object-index.json: object key index for S3-compatible storage
- object-storage/backup-restore-plan.json: backup and restore procedure for operational deployments
- connectors/ckan-action-payload.json: CKAN Action API package/resource payload description
- connectors/ckan-publication-contract.json: non-destructive CKAN connector contract
- connectors/ckan-publication-dry-run.json: dry-run description of intended CKAN calls
- connectors/portal-publication-readiness.json: readiness gate before portal publication
- rdf-store/export-plan.json: SPARQL Graph Store Protocol export plan
- rdf-store/named-graph-index.json: named graph mapping for RDF artifacts
- rdf-store/sparql-smoke-queries.rq: SPARQL smoke queries for exported graphs
- rdf-store/readiness.json: readiness gate before RDF store export
- evaluation/measurement-model.json: construct and indicator model for dissertation evaluation
- evaluation/dataset-suitability-card.json: run-level dataset suitability card
- evaluation/comparative-baseline-protocol.json: protocol for comparing SODPUB with ad-hoc and portal-native baselines
- evaluation/dissertation-evaluation-readiness.json: readiness gate for including a run in dissertation evaluation
- data-quality/issue-register.json: structured register of detected technical, completeness, consistency, validation, and governance issues
- data-quality/column-quality-matrix.json: per-column quality scores for completeness, uniqueness, type strength, and header normalization
- data-quality/remediation-plan.json: prioritized remediation actions derived from the issue register
- data-quality/rule-severity-profile.json: rule-level confidence and severity profile for generated suggestions
- schema-intelligence/primary-key-candidates.json: scored candidate identifier columns
- schema-intelligence/column-constraint-profile.json: inferred requiredness, datatype, uniqueness, and CSVW constraint hints
- schema-intelligence/schema-drift-policy.json: policy for future schema-drift detection
- schema-intelligence/schema-validation-plan.json: validation plan for future dataset releases
- schema-intelligence/foreign-key-candidate-hints.json: naming-based foreign-key hints requiring external confirmation
- rules/rule-registry.json: static registry of built-in SODPUB rules
- rules/rule-execution-trace.json: run-level trace of executed rule suggestions
- rules/rule-explainability-report.json: explainability report for each rule that produced suggestions
- rules/automation-decision-matrix.json: transparent split between automatic-eligible and human-review transformations
- rules/rule-plugin-contract.json: extension contract for future rule plugins
- privacy/privacy-risk-assessment.json: heuristic pre-check for privacy-relevant columns and uniqueness risk
- privacy/disclosure-risk-register.json: structured register of possible disclosure risks
- privacy/data-minimization-checklist.json: column-level checklist for publication necessity
- privacy/access-control-policy.json: role and publication gate policy for privacy-sensitive runs
- privacy/redaction-suggestion-plan.json: review plan for redaction, generalization, aggregation, or legal-basis documentation
- release/version-manifest.json: release candidate metadata with quality and review summary
- release/dataset-version-diff.json: before/after version diff for rows, columns, schema changes, and accepted changes
- release/publication-decision-record.json: publication gate decision with rationale and gate results
- release/release-notes.md: human-readable release notes for the improved dataset
- release/landing-page-metadata.json: landing-page metadata for publishing the improved dataset and evidence links
- observability/runtime-metrics.json: run-level runtime, quality, validation, and review metrics
- observability/runtime-health-report.json: health status for the completed workflow run
- observability/slo-policy.json: suggested service-level objectives for deployed SODPUB instances
- observability/error-taxonomy.json: structured error taxonomy for operational classification
- observability/monitoring-dashboard-spec.json: dashboard widget specification for monitoring deployments
- security/threat-model.json: threat model for untrusted input, connectors, publication, and evidence tampering
- security/api-security-policy.json: API security policy for production deployments
- security/secrets-configuration-checklist.json: secret handling checklist for connector credentials
- security/deployment-hardening-checklist.json: deployment hardening checklist
- security/security-review-gate.json: security gate before external publication
- compliance/standards-coverage-matrix.json: coverage matrix for CSVW, DCAT, DCAT-AP.de, PROV-O, SHACL, DQV, and RO-Crate-oriented evidence
- compliance/profile-conformance-roadmap.json: roadmap from lightweight checks toward stricter profile validation
- compliance/vocabulary-usage-index.json: RDF vocabulary prefix and artifact usage index
- compliance/interoperability-risk-assessment.json: interoperability risk register for publication readiness
- compliance/standards-citation-map.json: standards-to-artifact citation support for manuscript writing
- publication/replication-package-manifest.json: minimum artifact set and reproduction steps for replication packages
- publication/zenodo-metadata-draft.json: draft metadata for DOI-oriented archival deposition
- publication/github-release-plan.json: GitHub release plan for evidence package publication
- publication/artifact-citation-bundle.json: citation targets and manuscript-use guidance
- publication/open-science-readiness.json: open-science readiness gate for archiving and reuse
- deployment/production-readiness.json: production deployment readiness checklist
- deployment/environment-variable-matrix.json: grouped environment variable and secret matrix
- deployment/docker-compose-production-profile.json: Docker Compose service roles and production hardening expectations
- deployment/kubernetes-deployment-sketch.json: Kubernetes resource sketch for institutional deployments
- deployment/operational-runbook.json: operational procedures for validation, connector failure, restore, and archiving
- connectors/connector-capability-matrix.json: capability matrix for CKAN, Neo4j, PostgreSQL, object storage, RDF store, and Camunda
- connectors/connector-health-checklist.json: connector health-check checklist for configuration, reachability, credentials, safety, and auditability
- connectors/connector-fallback-plan.json: fallback plan preserving the local evidence package when connectors fail
- connectors/connector-publication-safety-matrix.json: connector-side-effect and publication-safety matrix
- connectors/connector-integration-test-plan.json: integration test plan for optional external connectors
- federation/catalog-federation-plan.json: plan for catalog, portal, object-storage, RDF-store, and evidence-package federation
- federation/harvesting-endpoint-descriptor.json: descriptor for static DCAT files or future harvesting endpoints
- federation/portal-federation-checklist.json: checklist for stable identifiers, distributions, licensing, publisher metadata, and themes
- federation/catalog-record-preview.json: preview of the catalog record generated from the SODPUB run
- federation/federation-quality-gate.json: quality gate before metadata is exposed to harvesters or catalog federation
- validation/strict-validation-policy.json: strict validation policy for CSVW, SHACL, DCAT, and DCAT-AP.de
- validation/external-validator-contract.json: input/output contract for external validator adapters and raw outputs
- validation/profile-validation-summary.json: internal profile readiness summary before external validators
- validation/strict-validation-gate.json: research and production strict-validation gate
- validation/validator-command-templates.json: command templates for pySHACL, Jena SHACL, and CSVW validators
- orchestration/runtime-execution-mode.json: local API, Camunda contract, and Camunda runtime execution mode overview
- orchestration/camunda-runtime-adapter-contract.json: Zeebe runtime adapter contract and task semantics
- orchestration/worker-runtime-checklist.json: checklist mapping BPMN task types to evidence artifacts
- orchestration/runtime-equivalence-plan.json: plan for comparing local API and Camunda runtime outputs
- validation/external-validator-run-plan.json: executable plan for environment-specific external validators
- validation/external-validator-readiness.json: readiness gate before external validator execution
- validation/external-validator-results.json: normalized external validator results or deterministic placeholder
- validation/external-validator-normalization-map.json: mapping from validator-specific output to SODPUB issue shape
- validation/external-validator-adapter-status.json: adapter availability and production integration status
- validation/external-validator-raw/README.md: reserved directory description for raw validator outputs
- operator-console/workflow-dashboard.json: UI-oriented workflow stage and key metric summary
- operator-console/gate-decision-summary.json: consolidated publication gate decision summary
- operator-console/review-queue.json: rejected and low-confidence review items for data stewards and auditors
- operator-console/download-bundle-index.json: grouped artifact bundles for operator downloads
- operator-console/next-action-plan.json: prioritized next actions derived from publication gates
- approval/role-permission-matrix.json: role and permission model for operators, data stewards, privacy reviewers, auditors, and admins
- approval/approval-workflow-state.json: current approval state derived from quality, validation, privacy, security, federation, and strict validation gates
- approval/publication-approval-record.json: publication approval record with pending signoff placeholders
- approval/exception-request-template.json: structured template for documented publication exceptions
- approval/signoff-checklist.json: role-based signoff checklist before external publication
- approval/signoff-ledger.json: mutable role-based signoff ledger for final publication approval
- approval/signoff-api-contract.json: API contract for reading and recording signoffs
- approval/approval-audit-policy.json: audit policy for signoff and final-decision events
- approval/signoff-validation-report.json: validation report for missing, blocking, and incomplete signoffs
- approval/final-publication-decision.json: final publication decision derived from gates and signoffs
- orchestration/worker-task-io-schema.json: task-level input/output and evidence artifact schema for worker execution
- orchestration/zeebe-subscription-plan.json: Zeebe task subscription plan and runtime environment requirements
- orchestration/worker-error-handling-policy.json: retryable and non-retryable worker error policy
- orchestration/worker-dead-letter-queue-template.json: dead-letter queue record template for failed worker tasks
- orchestration/worker-replay-plan.json: replay modes and safety rules for failed or repeated workflow runs
- orchestration/worker-handler-registry.json: task-type to handler-name registry for future Zeebe execution
- orchestration/worker-handler-implementation-plan.json: phased implementation plan for handler scaffolding, local dispatch, Zeebe subscriptions, and equivalence testing
- orchestration/worker-task-simulation-plan.json: contract-dispatch simulation plan for worker tasks
- orchestration/worker-evidence-write-contract.json: evidence writing rules and path boundaries for worker execution
- orchestration/worker-runtime-acceptance-criteria.json: acceptance criteria for moving from scaffold to runtime execution
- orchestration/worker-dispatcher-contract.json: contract-dispatch mapping for task types, handlers, variables, and planned evidence writes
- orchestration/worker-dispatch-simulation-result.json: deterministic dispatch simulation for all BPMN task types
- orchestration/worker-variable-validation-schema.json: required variable schema for each worker task
- orchestration/worker-task-output-envelope-schema.json: output envelope schema for completed, failed, skipped, and human-gated worker tasks
- orchestration/worker-dispatch-audit-template.json: audit event templates for worker dispatch lifecycle events
- testing/runtime-equivalence-test-suite.json: local API, worker dispatch, and future Zeebe runtime equivalence tests
- testing/runtime-equivalence-comparison-template.json: template for documenting local API versus Zeebe runtime comparisons
- testing/deterministic-fixture-index.json: deterministic fixture catalog for CI and regression tests
- testing/regression-test-matrix.json: regression test matrix by functional area
- testing/ci-quality-gate.json: CI-oriented quality gate derived from validation and quality evidence
- testing/release-regression-checklist.json: release checklist with build, test, and validation commands
- artifact-access/artifact-access-policy.json: artifact visibility and access-control policy
- artifact-access/artifact-download-index.json: operator-facing artifact download index
- artifact-access/safe-artifact-path-policy.json: safe path resolution policy for file downloads
- artifact-access/artifact-bundle-catalog.json: grouped artifact bundle catalog
- artifact-access/artifact-citation-index.json: citation-oriented artifact index
- artifact-access/artifact-access-api-contract.json: API contract for artifact access and downloads
- preview/data-preview-sample.json: first-row sample preview of original and improved CSV data
- preview/column-profile-index.json: UI-oriented column profile index with before/after context
- preview/transformation-preview.json: bounded preview of accepted transformations
- preview/data-dictionary-draft.json: generated data dictionary draft for steward verification
- preview/column-issue-index.json: column-level validation and completeness issue index
- preview/preview-api-contract.json: API contract for dataset preview access
- dictionary/data-dictionary-stewardship-plan.json: steward workflow for verifying and approving dictionary entries
- dictionary/controlled-vocabulary-hint-index.json: column-level controlled vocabulary hints
- dictionary/data-dictionary-completeness-report.json: completeness metrics for dictionary descriptions and steward review
- dictionary/data-dictionary-approval-state.json: publication metadata approval state for the dictionary
- dictionary/data-dictionary-change-template.json: update template for dictionary edits
- dictionary/data-dictionary-api-contract.json: API contract for reading and updating the dictionary
- dictionary/data-dictionary-change-log.json: change log for steward dictionary edits
- metadata-stewardship/publication-metadata-draft.json: steward-editable publication metadata draft
- metadata-stewardship/metadata-stewardship-plan.json: workflow for completing harvestable metadata
- metadata-stewardship/dcat-field-editor-schema.json: editable DCAT/DCAT-AP.de-oriented field schema
- metadata-stewardship/metadata-completeness-report.json: completeness report for required publication metadata
- metadata-stewardship/metadata-approval-state.json: harvesting approval state for publication metadata
- metadata-stewardship/metadata-change-template.json: update template for publication metadata edits
- metadata-stewardship/metadata-change-log.json: change log for publication metadata edits
- metadata-stewardship/metadata-api-contract.json: API contract for publication metadata read and update operations
- metadata-stewardship/metadata-materialization-plan.json: plan for regenerating DCAT and DCAT-AP.de-oriented Turtle from steward metadata
- metadata-stewardship/metadata-materialization-readiness.json: readiness state before metadata materialization
- metadata-stewardship/metadata-materialization-report.json: report of source metadata and generated materialization targets
- metadata-stewardship/metadata-sync-status.json: synchronization status between steward metadata and generated RDF metadata
- metadata-stewardship/metadata-materialization-api-contract.json: API contract for metadata materialization endpoints
- package-refresh/package-refresh-policy.json: policy for keeping checksums and package archive current after mutable API operations
- package-refresh/package-refresh-status.json: current freshness state of the evidence package archive
- package-refresh/package-refresh-api-contract.json: API contract for package refresh endpoints
- package-refresh/repackaging-plan.json: step-by-step plan for regenerating checksums and the zip archive
- package-refresh/post-completion-mutation-registry.json: registry of mutable operations that require a package refresh
- package-refresh/package-integrity-validation-state.json: validation state after package refresh
- release-freeze/release-freeze-policy.json: policy for creating immutable archival release snapshots
- release-freeze/release-freeze-readiness.json: readiness checks before freezing a release
- release-freeze/immutable-release-snapshot.json: planned or frozen immutable release snapshot
- release-freeze/release-freeze-checklist.json: checklist for release freezing
- release-freeze/archive-publication-gate.json: publication gate for archival release readiness
- release-freeze/release-freeze-api-contract.json: API contract for release freeze endpoints
- graph/neo4j-graph-model.json: Neo4j graph model for SODPUB runs, packages, artifacts, suggestions, quality metrics, and validation issues
- graph/neo4j-import-plan.json: explicit Neo4j import plan and expected graph shape
- graph/neo4j-readiness.json: readiness checks before Neo4j import
- graph/neo4j-smoke-query-suite.json: smoke query suite for validating the imported graph
- graph/neo4j-import-result.json: latest Neo4j import and smoke-test execution result
- graph/neo4j-api-contract.json: API contract for Neo4j graph import and smoke-test endpoints
- graph/neo4j-constraints.cypher: Neo4j constraints and indexes
- graph/neo4j-import.cypher: generated Cypher import script
- graph/neo4j-smoke-queries.cypher: generated Cypher smoke queries
- validation/external-validator-execution-profile.json: execution modes and concrete command decomposition for external validators
- validation/external-validator-command-availability.json: validator command availability checks
- validation/external-validator-normalized-issues.json: normalized external validator issues
- validation/external-validator-execution-summary.json: external validator execution summary and production gate
- validation/external-validator-ci-recipe.json: CI recipe for installing and executing external validators
- validation/external-validator-execution-api-contract.json: API contract for validator status and execution endpoints
- orchestration/zeebe-worker-subscription-runtime.json: Zeebe subscription runtime activation guard and strategy
- orchestration/zeebe-worker-handler-status.json: task-level Zeebe handler subscription and execution status
- orchestration/zeebe-job-completion-contract.json: task completion and failure envelope contract
- orchestration/zeebe-runtime-equivalence-checkpoint.json: equivalence checkpoint before production mutation handlers
- orchestration/zeebe-runtime-risk-register.json: risks and mitigations for Zeebe-backed runtime execution
- orchestration/zeebe-runtime-api-contract.json: worker runtime entrypoints and required Zeebe environment
- testing/runtime-equivalence-harness.json: runtime equivalence harness definition
- testing/runtime-equivalence-signature-local.json: normalized local API runtime signature
- testing/runtime-equivalence-signature-zeebe-dispatch.json: normalized Zeebe-dispatch runtime signature
- testing/runtime-equivalence-comparison-result.json: strict and warning-level runtime equivalence comparison result
- testing/runtime-equivalence-difference-policy.json: allowed and non-negotiable runtime difference policy
- testing/runtime-equivalence-execution-plan.json: execution plan for runtime equivalence verification
- testing/runtime-equivalence-harness-api-contract.json: API contract for runtime equivalence harness endpoints
- evaluation/dissertation-study-protocol.json: dissertation-level study protocol for comparing SODPUB with baselines
- evaluation/evaluation-run-record-schema.json: schema for extracting standardized evaluation run records
- evaluation/condition-comparison-template.json: comparison template for ad-hoc, portal-native, and SODPUB conditions
- evaluation/batch-evaluation-aggregation-plan.json: aggregation plan for multi-run evaluation results
- evaluation/descriptive-statistics-template.json: descriptive statistics template for dissertation reporting
- evaluation/validity-threat-register.json: threats to validity and mitigations for empirical evaluation
- evaluation/dissertation-evaluation-api-contract.json: API contract for dissertation evaluation aggregation endpoints
- operator-console/guided-workflow-state.json: user-facing workflow progress state
- operator-console/action-center-summary.json: action-center cards and next required actions
- operator-console/job-progress-checklist.json: end-to-end job progress checklist
- operator-console/frontend-panel-registry.json: registry of frontend panels and their API endpoints
- operator-console/user-journey-map.json: persona-specific SODPUB user journeys
- operator-console/ux-readiness-gate.json: UX readiness checks for the selected job
- operator-console/guided-action-api-contract.json: API contract for guided action-center access
- operator-console/operator-action-execution-policy.json: policy for explicit operator-triggered actions
- operator-console/quick-action-registry.json: endpoint-backed quick actions for the selected job
- operator-console/operator-action-safety-matrix.json: safety profile for available operator actions
- operator-console/operator-command-palette.json: grouped command-palette actions for the frontend
- operator-console/operator-action-history.json: mutable action history placeholder
- operator-console/operator-action-audit-template.json: audit event template for operator actions
- operator-console/operator-action-api-contract.json: API contract for operator action registry access
- operator-console/operator-action-history-schema.json: schema for immutable operator action history entries
- operator-console/operator-action-outcome-summary.json: summary of completed, failed, skipped, and refresh-requiring actions
- operator-console/operator-action-result-index.json: action-level result index for the command palette
- operator-console/operator-action-lifecycle-policy.json: lifecycle policy for requested, completed, failed, and refresh-required actions
- operator-console/operator-action-replay-plan.json: replay plan for operator action histories
- operator-console/operator-action-history-api-contract.json: API contract for action history access
- operator-console/operator-action-replay-report.json: placeholder for future operator action replay results
- stewardship/steward-workbench-state.json: unified state for dictionary and publication metadata stewardship
- stewardship/dictionary-edit-form-schema.json: frontend form schema for steward data dictionary edits
- stewardship/publication-metadata-edit-form-schema.json: frontend form schema for steward publication metadata edits
- stewardship/steward-edit-validation-rules.json: validation rules for steward edits
- stewardship/steward-edit-session-template.json: template for a documented steward editing session
- stewardship/steward-workbench-readiness.json: readiness checks for opening the steward workbench
- stewardship/steward-workbench-api-contract.json: API contract for steward workbench and edit endpoints
- stewardship/steward-workbench-audit-template.json: audit template for steward workbench events
- stewardship/steward-interactive-edit-plan.json: interactive editing plan for dictionary and publication metadata
- stewardship/steward-form-default-values.json: frontend-safe default values for steward forms
- stewardship/steward-form-submission-contract.json: submission contract for steward form updates
- stewardship/steward-edit-impact-preview.json: expected artifact and package effects of steward edits
- stewardship/steward-inline-validation-report.json: inline validation report template for steward forms
- stewardship/steward-interactive-ui-state.json: default interactive UI state for steward workbench
- stewardship/steward-interactive-api-contract.json: API contract for interactive steward editing
- evaluation/evaluation-dashboard-spec.json: dashboard specification for dissertation evaluation results
- evaluation/evaluation-metric-catalog.json: definitions and interpretations for evaluation metrics
- evaluation/evaluation-csv-export-schema.json: CSV export schema for evaluation run records
- evaluation/evaluation-participant-task-protocol.json: task protocol for empirical evaluation sessions
- evaluation/evaluation-data-management-plan.json: data management plan for evaluation artifacts
- evaluation/evaluation-analysis-notebook-plan.json: notebook plan for reproducible analysis
- evaluation/evaluation-export-api-contract.json: API contract for evaluation exports and dashboard access
- ops/production-readiness-checklist.json: production readiness checklist for deployment operation
- ops/service-health-contract.json: health endpoint contract and expected fields
- ops/docker-compose-service-matrix.json: Docker Compose service roles, profiles, and ports
- ops/observability-metric-catalog.json: operational metrics for production monitoring
- ops/smoke-test-plan.json: deployment smoke test plan
- ops/backup-restore-drill-plan.json: backup and restore drill plan
- ops/incident-response-runbook.json: incident response runbook for operational failures
- ops/deployment-readiness-gate.json: required deployment readiness gate
- ops/ops-api-contract.json: API contract for health and operational readiness endpoints
- ci/github-ci-workflow-spec.json: GitHub CI workflow specification
- ci/github-release-workflow-spec.json: GitHub release workflow specification
- ci/branch-protection-policy.json: recommended repository branch protection policy
- ci/dependency-update-policy.json: dependency update and verification policy
- ci/reproducible-build-attestation-plan.json: reproducible build attestation plan
- ci/container-build-matrix.json: container build matrix and smoke tests
- ci/ci-quality-gate-status.json: CI quality gate status placeholder
- ci/release-tagging-policy.json: release tagging policy
- ci/ci-release-api-contract.json: API contract for CI release readiness
- api/openapi.json: generated OpenAPI 3.1 specification
- api/openapi-endpoint-index.json: grouped API endpoint index
- api/api-client-generation-plan.json: client-generation plan for TypeScript and Python clients
- api/api-documentation-portal-spec.json: documentation portal specification
- api/api-example-requests.json: curl examples for common API workflows
- api/postman-collection.json: generated Postman collection
- api/api-docs-readiness-gate.json: API documentation readiness gate
- api/openapi-api-contract.json: API contract for documentation endpoints
- docs/developer-onboarding-guide.json: developer onboarding guide for local setup and first successful run
- docs/local-demo-runbook.json: deterministic local demo runbook and troubleshooting
- docs/evidence-package-guide.json: guide to evidence package directories and their scientific meaning
- docs/architecture-decision-record-index.json: architecture decision record index
- docs/dissertation-integration-guide.json: mapping from SODPUB artifacts to dissertation contributions
- docs/troubleshooting-knowledge-base.json: troubleshooting knowledge base for common failures
- docs/documentation-site-map.json: documentation site map for external reuse
- docs/documentation-readiness-gate.json: documentation readiness checks
- docs/developer-documentation-api-contract.json: API contract for documentation guide endpoints
- cli/cli-command-catalog.json: catalog of CLI commands and npm shortcuts
- cli/researcher-command-cookbook.json: researcher-oriented CLI recipes
- cli/automation-script-index.json: maintained index of repository automation scripts
- cli/environment-diagnostics-plan.json: environment diagnostics plan used by the doctor command
- cli/package-validation-command-contract.json: contract for package validation CLI output and exit codes
- cli/batch-evaluation-command-contract.json: contract for batch evaluation CLI output
- cli/cli-output-schema.json: expected JSON stdout schemas for CLI tools
- cli/command-readiness-gate.json: readiness checks for documented CLI commands
- cli/cli-api-contract.json: API contract for CLI command documentation access
- privacy/personal-data-pattern-report.json: column-name and sample-value personal-data pattern screening
- privacy/quasi-identifier-risk-score.json: uniqueness-based quasi-identifier risk scoring
- privacy/sensitive-column-evidence.json: sensitive-column evidence derived from column names
- privacy/publication-privacy-gate.json: publication gate derived from personal-data and quasi-identifier screening
- privacy/privacy-review-workflow.json: privacy review states and required decision fields
- privacy/redaction-decision-template.json: redaction or publication decision template for risky columns
- privacy/data-protection-impact-note.json: technical data-protection impact note
- privacy/privacy-audit-api-contract.json: API contract for privacy screening artifacts
- redacted/dataset_redacted.csv: technically redacted CSV derived from the improved dataset
- redaction/redaction-rule-catalog.json: redaction strategy catalog
- redaction/redaction-execution-plan.json: executable redaction plan derived from the privacy gate
- redaction/redacted-dataset-preview.json: preview of redacted records without requiring raw artifact inspection
- redaction/redaction-impact-summary.json: affected-column and affected-cell summary
- redaction/release-safe-column-set.json: column-level release mode index
- redaction/anonymization-policy.json: technical anonymization and redaction policy
- redaction/redaction-workflow-state.json: workflow state for redaction review
- redaction/redaction-api-contract.json: API contract for redaction artifacts
- release-candidate/dataset_for_publication.csv: selected dataset artifact intended for publication workflows
- release/release-candidate-dataset-selector.json: selector explaining whether improved or redacted data were selected
- release/release-candidate-manifest.json: manifest for the privacy-aware release candidate
- release/release-artifact-routing-plan.json: routing plan for downloads and connectors
- release/release-download-index.json: download index for release candidate and review artifacts
- release/connector-dataset-routing-policy.json: connector policy for privacy-aware dataset publication
- release/publication-package-readiness-gate.json: readiness gate for publication package use
- release/release-candidate-provenance.json: provenance for release candidate selection
- release/release-candidate-api-contract.json: API contract for release candidate artifacts
- public-release/dataset.csv: stable dataset file for public reuse
- public-release/dcat.ttl: DCAT metadata copied into the public release bundle
- public-release/dcat-ap-de.ttl: DCAT-AP.de metadata copied into the public release bundle
- public-release/datapackage.json: tabular data package copied into the public release bundle
- public-release/README.md: public release README
- public-release/LICENSE.txt: public release license note
- release/public-release.zip: zipped public release bundle
- release/public-release-bundle-manifest.json: manifest for public release bundle files
- release/public-release-file-index.json: file index for public release contents
- release/public-release-license-note.json: license and publisher note for public reuse
- release/public-release-reuse-guide.json: reuse guidance for public bundle consumers
- release/public-release-citation-note.json: citation note for public release consumers
- release/public-release-readiness-gate.json: readiness gate for public release publication
- release/public-release-api-contract.json: API contract for public release artifacts
- deposit/research-repository-deposit-plan.json: repository deposit plan for DOI-backed publication
- deposit/zenodo-metadata.json: Zenodo metadata draft
- deposit/codemeta.json: CodeMeta software metadata draft
- deposit/github-release-draft.md: GitHub release-note draft
- deposit/software-availability-statement.md: software availability statement
- deposit/data-availability-statement.md: data availability statement
- deposit/open-science-compliance-checklist.json: open-science deposit checklist
- deposit/release-artifact-inventory.json: inventory of artifacts intended for deposit
- deposit/deposit-readiness-gate.json: readiness gate for repository deposit
- deposit/deposit-api-contract.json: API contract for deposit artifacts
- supply-chain/dependency-inventory.json: dependency inventory derived from package.json and package-lock.json
- supply-chain/sbom-spdx.json: SPDX-style software bill of materials
- supply-chain/license-compliance-report.json: license review and compliance report
- supply-chain/vulnerability-audit-plan.json: vulnerability audit plan for npm dependencies
- supply-chain/package-lock-integrity-summary.json: package-lock integrity summary
- supply-chain/build-provenance-attestation.json: local build provenance attestation draft
- supply-chain/dependency-risk-register.json: supply-chain dependency risk register
- supply-chain/supply-chain-readiness-gate.json: readiness gate for software supply-chain publication
- supply-chain/supply-chain-api-contract.json: API contract for supply-chain artifacts
- security/role-permission-matrix.json: production role and permission matrix
- security/endpoint-authorization-matrix.json: endpoint-level authorization matrix
- security/security-headers-policy.json: recommended security header policy
- security/rate-limit-policy.json: production rate-limit policy
- security/secret-exposure-scan-plan.json: secret exposure scan plan
- security/production-auth-configuration-guide.json: supported authentication deployment modes
- security/audit-trail-completeness-policy.json: required audit event coverage for state-changing endpoints
- security/security-hardening-readiness-gate.json: production security hardening readiness gate
- security/security-hardening-api-contract.json: API contract for security hardening artifacts
- frontend/information-architecture.json: frontend navigation and panel information architecture
- frontend/status-card-model.json: dashboard card model for frontend status summaries
- frontend/workflow-stepper.json: guided frontend workflow stepper model
- frontend/empty-state-catalog.json: user-facing empty-state catalog
- frontend/error-state-catalog.json: user-facing error-state catalog
- frontend/accessibility-checklist.json: frontend accessibility checklist
- frontend/telemetry-plan.json: privacy-preserving frontend telemetry plan
- frontend/frontend-product-readiness-gate.json: frontend product readiness gate
- frontend/frontend-product-api-contract.json: API contract for frontend readiness artifacts
- integration/integration-endpoint-registry.json: registry of local and production integration endpoints
- integration/connector-health-probe-plan.json: health probe plan for CKAN, RDF store, Neo4j, object storage, and Zeebe
- integration/integration-smoke-test-matrix.json: smoke-test matrix for local, connector, release, and security flows
- integration/runtime-config-checklist.json: runtime configuration checklist for external systems
- integration/end-to-end-pilot-scenario.json: controlled pilot scenario across roles and connectors
- integration/integration-failure-mode-register.json: expected failure modes and required behavior
- integration/integration-acceptance-criteria.json: acceptance criteria for controlled integration pilots
- integration/integration-readiness-gate.json: readiness gate for integration state completeness
- integration/integration-api-contract.json: API contract for integration health artifacts
- orchestration/zeebe-cutover-plan.json: staged plan for moving from local pipeline to Zeebe runtime
- orchestration/zeebe-runtime-operational-readiness.json: readiness gate for controlled Zeebe runtime pilots
- orchestration/zeebe-task-retry-boundary.json: task retry and timeout boundary for Zeebe workers
- orchestration/zeebe-worker-heartbeat-policy.json: heartbeat and stalled-worker policy
- orchestration/zeebe-variable-mapping-contract.json: Zeebe process variable mapping contract
- orchestration/zeebe-local-parity-gate.json: local/Zeebe parity gate
- orchestration/zeebe-incident-runbook.json: Zeebe incident response runbook
- orchestration/zeebe-pilot-rollout-checklist.json: controlled Zeebe pilot rollout checklist
- orchestration/zeebe-cutover-api-contract.json: API contract for Zeebe cutover artifacts
- maintainability/architecture-layer-index.json: architecture layer index for codebase navigation
- maintainability/module-boundary-map.json: module boundary map for pipeline, API, frontend, worker, and connectors
- maintainability/source-file-size-report.json: source file size report for refactoring prioritization
- maintainability/refactoring-backlog.json: prioritized refactoring backlog
- maintainability/dead-code-review-plan.json: dead-code and duplicate-contract review plan
- maintainability/test-coverage-roadmap.json: roadmap for unit, integration, end-to-end, runtime, and security tests
- maintainability/naming-convention-guide.json: naming conventions for artifacts, factories, endpoints, and readiness gates
- maintainability/code-ownership-matrix.json: maintainer and reviewer ownership matrix
- maintainability/maintainability-risk-register.json: maintainability risk register
- maintainability/maintainability-readiness-gate.json: readiness gate for maintainability claims
- maintainability/maintainability-api-contract.json: API contract for maintainability artifacts
- refactoring/refactoring-execution-plan.json: phased plan for safe router, writer, and frontend panel extraction
- refactoring/api-router-extraction-map.json: target API router map for splitting services/api/src/index.ts
- refactoring/pipeline-artifact-writer-registry.json: target writer registry for splitting packages/core/src/pipeline.ts
- refactoring/domain-writer-migration-checklist.json: checklist for moving artifact groups into writer modules
- refactoring/dependency-direction-matrix.json: allowed and forbidden dependency directions after refactoring
- refactoring/refactoring-regression-suite-plan.json: regression suite for preserving evidence semantics
- refactoring/api-route-smoke-test-plan.json: smoke-test plan for extracted API routers
- refactoring/refactoring-decision-log-template.json: decision-log template for refactoring changes
- refactoring/refactoring-execution-readiness-gate.json: readiness gate for beginning contract-preserving refactoring
- refactoring/refactoring-api-contract.json: API contract for refactoring artifacts
- api-router/api-router-registry.json: domain registry for planned API router modules
- api-router/route-handler-contract.json: route handler dependency and behavior contract
- api-router/api-middleware-boundary-plan.json: middleware ordering and boundary plan
- api-router/api-router-migration-sequence.json: staged sequence for safe router extraction
- api-router/api-route-smoke-assertion-catalog.json: smoke assertions for extracted routes
- api-router/api-auth-audit-parity-matrix.json: auth and audit parity matrix for route extraction
- api-router/api-router-file-scaffold-index.json: compiled route descriptor scaffold index
- api-router/api-route-extraction-status.json: current extraction status
- api-router/api-router-modularization-readiness-gate.json: readiness gate for router modularization
- api-router/api-router-modularization-api-contract.json: API contract for router modularization artifacts
- api-router/docs-router-runtime-extraction-record.json: runtime extraction record for docs and CLI routes
- api-router/docs-router-response-shape-contract.json: response-shape contract for extracted docs router
- api-router/docs-router-smoke-test-plan.json: smoke-test plan for extracted docs router
- api-router/docs-router-auth-parity-record.json: auth parity record for docs router extraction
- api-router/docs-router-import-reduction-plan.json: remaining import cleanup plan after extraction
- api-router/docs-router-extraction-readiness-gate.json: readiness gate for the next safe router extraction
- api-router/docs-router-extraction-api-contract.json: API contract for docs router extraction artifacts
- api-router/artifact-router-runtime-extraction-record.json: runtime extraction record for artifact routes
- api-router/artifact-router-path-safety-contract.json: path traversal and download safety contract for artifact routes
- api-router/artifact-router-response-shape-contract.json: response shape contract for extracted artifact routes
- api-router/artifact-router-audit-parity-record.json: audit parity record for package downloads
- api-router/artifact-router-smoke-test-plan.json: smoke test plan for artifact router extraction
- api-router/artifact-router-extraction-readiness-gate.json: readiness gate for artifact router extraction
- api-router/artifact-router-extraction-api-contract.json: API contract for artifact router extraction artifacts
- api-router/ops-router-runtime-extraction-record.json: runtime extraction record for health, ops readiness, and CI readiness routes
- api-router/ops-router-response-shape-contract.json: response shape contract for extracted ops routes
- api-router/ops-router-auth-boundary-record.json: auth boundary record for public health and authenticated /api ops routes
- api-router/ops-router-config-dependency-contract.json: configuration dependency contract for ops routes
- api-router/ops-router-smoke-test-plan.json: smoke test plan for ops router extraction
- api-router/ops-router-extraction-readiness-gate.json: readiness gate for ops router extraction
- api-router/ops-router-extraction-api-contract.json: API contract for ops router extraction artifacts
- api-router/readiness-artifact-router-runtime-extraction-record.json: runtime extraction record for read-only readiness artifact routes
- api-router/readiness-artifact-router-route-map.json: route map for extracted readiness artifact routes
- api-router/readiness-artifact-router-response-shape-contract.json: response shape contract for readiness artifact routes
- api-router/readiness-artifact-router-auth-parity-record.json: auth parity record for readiness artifact routes
- api-router/readiness-artifact-router-artifact-group-contract.json: artifact group contract for readiness routes
- api-router/readiness-artifact-router-smoke-test-plan.json: smoke test plan for readiness artifact router extraction
- api-router/readiness-artifact-router-extraction-readiness-gate.json: readiness gate for readiness artifact router extraction
- api-router/readiness-artifact-router-extraction-api-contract.json: API contract for readiness artifact router extraction artifacts
- api-router/stewardship-router-runtime-extraction-record.json: runtime extraction record for stewardship routes
- api-router/stewardship-router-mutation-safety-contract.json: mutation safety contract for data dictionary and publication metadata updates
- api-router/stewardship-router-response-shape-contract.json: response shape contract for extracted stewardship routes
- api-router/stewardship-router-audit-parity-record.json: audit parity record for stewardship access and mutations
- api-router/stewardship-router-smoke-test-plan.json: smoke test plan for stewardship router extraction
- api-router/stewardship-router-extraction-readiness-gate.json: readiness gate for stewardship router extraction
- api-router/stewardship-router-extraction-api-contract.json: API contract for stewardship router extraction artifacts
- api-router/publication-package-router-runtime-extraction-record.json: runtime extraction record for release, deposit, package refresh, and metadata materialization routes
- api-router/publication-package-mutation-safety-contract.json: mutation safety contract for release freeze, package refresh, and metadata materialization
- api-router/publication-package-response-shape-contract.json: response shape contract for extracted publication package routes
- api-router/publication-package-audit-parity-record.json: audit parity record for publication package mutations
- api-router/publication-package-router-smoke-test-plan.json: smoke test plan for publication package router extraction
- api-router/publication-package-router-extraction-readiness-gate.json: readiness gate for publication package router extraction
- api-router/publication-package-router-extraction-api-contract.json: API contract for publication package router extraction artifacts
- api-router/connector-router-runtime-extraction-record.json: runtime extraction record for connector routes
- api-router/connector-router-side-effect-safety-contract.json: side-effect safety contract for CKAN, RDF store, Neo4j, and object storage routes
- api-router/connector-router-response-shape-contract.json: response shape contract for extracted connector routes
- api-router/connector-router-audit-parity-record.json: audit parity record for connector side effects
- api-router/connector-router-smoke-test-plan.json: smoke test plan for connector router extraction
- api-router/connector-router-extraction-readiness-gate.json: readiness gate for connector router extraction
- api-router/connector-router-extraction-api-contract.json: API contract for connector router extraction artifacts
- api-router/privacy-validation-router-runtime-extraction-record.json: runtime extraction record for privacy, redaction, rule, schema, quality, and validator routes
- api-router/privacy-validation-router-safety-contract.json: safety contract for read-only privacy/quality routes and external validator execution
- api-router/privacy-validation-router-response-shape-contract.json: response shape contract for extracted privacy and validation routes
- api-router/privacy-validation-router-audit-parity-record.json: audit parity record for external validator execution
- api-router/privacy-validation-router-smoke-test-plan.json: smoke test plan for privacy validation router extraction
- api-router/privacy-validation-router-extraction-readiness-gate.json: readiness gate for privacy validation router extraction
- api-router/privacy-validation-router-extraction-api-contract.json: API contract for privacy validation router extraction artifacts
- api-router/job-lifecycle-router-runtime-extraction-record.json: runtime extraction record for job creation, listing, suggestions, review, and evidence manifest routes
- api-router/job-lifecycle-router-mutation-safety-contract.json: mutation safety contract for job creation and review completion
- api-router/job-lifecycle-router-response-shape-contract.json: response shape contract for extracted job lifecycle routes
- api-router/job-lifecycle-router-audit-parity-record.json: audit parity record for job creation, review, status changes, and package completion
- api-router/job-lifecycle-router-smoke-test-plan.json: smoke test plan for job lifecycle router extraction
- api-router/job-lifecycle-router-extraction-readiness-gate.json: readiness gate for job lifecycle router extraction
- api-router/job-lifecycle-router-extraction-api-contract.json: API contract for job lifecycle router extraction artifacts
- api-router/approval-operator-router-runtime-extraction-record.json: runtime extraction record for approval, signoff, and operator console routes
- api-router/approval-operator-router-mutation-safety-contract.json: mutation safety contract for approval signoff recording
- api-router/approval-operator-router-response-shape-contract.json: response shape contract for extracted approval and operator console routes
- api-router/approval-operator-router-audit-parity-record.json: audit parity record for signoff and final decision events
- api-router/approval-operator-router-smoke-test-plan.json: smoke test plan for approval operator router extraction
- api-router/approval-operator-router-extraction-readiness-gate.json: readiness gate for approval operator router extraction
- api-router/approval-operator-router-extraction-api-contract.json: API contract for approval operator router extraction artifacts
- api-router/runtime-worker-router-runtime-extraction-record.json: runtime extraction record for runtime equivalence and worker routes
- api-router/runtime-worker-router-mutation-safety-contract.json: mutation safety contract for runtime equivalence recomputation
- api-router/runtime-worker-router-response-shape-contract.json: response shape contract for extracted runtime equivalence and worker routes
- api-router/runtime-worker-router-audit-parity-record.json: audit parity record for runtime equivalence recomputation
- api-router/runtime-worker-router-smoke-test-plan.json: smoke test plan for runtime worker router extraction
- api-router/runtime-worker-router-extraction-readiness-gate.json: readiness gate for runtime worker router extraction
- api-router/runtime-worker-router-extraction-api-contract.json: API contract for runtime worker router extraction artifacts
- api-router/orchestration-overview-router-runtime-extraction-record.json: runtime extraction record for global orchestration overview routes
- api-router/orchestration-overview-router-safety-contract.json: read-only safety contract for orchestration overview routes
- api-router/orchestration-overview-router-response-shape-contract.json: response shape contract for extracted orchestration overview routes
- api-router/orchestration-overview-router-auth-parity-record.json: auth parity record for orchestration overview routes
- api-router/orchestration-overview-router-smoke-test-plan.json: smoke test plan for orchestration overview router extraction
- api-router/orchestration-overview-router-extraction-readiness-gate.json: readiness gate for orchestration overview router extraction
- api-router/orchestration-overview-router-extraction-api-contract.json: API contract for orchestration overview router extraction artifacts
- api-router/evaluation-router-runtime-extraction-record.json: runtime extraction record for evaluation routes
- api-router/evaluation-router-mutation-safety-contract.json: mutation safety contract for dissertation evaluation aggregation
- api-router/evaluation-router-response-shape-contract.json: response shape contract for extracted evaluation routes
- api-router/evaluation-router-audit-parity-record.json: audit parity record for evaluation aggregation
- api-router/evaluation-router-smoke-test-plan.json: smoke test plan for evaluation router extraction
- api-router/evaluation-router-extraction-readiness-gate.json: readiness gate for evaluation router extraction
- api-router/evaluation-router-extraction-api-contract.json: API contract for evaluation router extraction artifacts
- api-router/preview-artifact-access-router-runtime-extraction-record.json: runtime extraction record for preview and artifact access routes
- api-router/preview-artifact-access-router-safety-contract.json: safety contract for preview metadata and artifact download routes
- api-router/preview-artifact-access-router-response-shape-contract.json: response shape contract for extracted preview and artifact access routes
- api-router/preview-artifact-access-router-audit-parity-record.json: audit parity record for artifact downloads
- api-router/preview-artifact-access-router-smoke-test-plan.json: smoke test plan for preview artifact access router extraction
- api-router/preview-artifact-access-router-extraction-readiness-gate.json: readiness gate for preview artifact access router extraction
- api-router/preview-artifact-access-router-extraction-api-contract.json: API contract for preview artifact access router extraction artifacts
- api-router/domain-artifact-summary-router-runtime-extraction-record.json: runtime extraction record for domain artifact summary routes
- api-router/domain-artifact-summary-router-safety-contract.json: read-only safety contract for domain artifact summary routes
- api-router/domain-artifact-summary-router-response-shape-contract.json: response shape contract for extracted domain artifact summary routes
- api-router/domain-artifact-summary-router-auth-parity-record.json: auth parity record for domain artifact summary routes
- api-router/domain-artifact-summary-router-smoke-test-plan.json: smoke test plan for domain artifact summary router extraction
- api-router/domain-artifact-summary-router-extraction-readiness-gate.json: readiness gate for domain artifact summary router extraction
- api-router/domain-artifact-summary-router-extraction-api-contract.json: API contract for domain artifact summary router extraction artifacts
- api-router/legacy-artifact-audit-router-runtime-extraction-record.json: runtime extraction record for legacy artifact and audit event routes
- api-router/legacy-artifact-audit-router-safety-contract.json: safety contract for legacy direct artifact serving and audit reads
- api-router/legacy-artifact-audit-router-response-shape-contract.json: response shape contract for extracted legacy artifact and audit routes
- api-router/legacy-artifact-audit-router-auth-parity-record.json: auth parity record for legacy artifact and audit routes
- api-router/legacy-artifact-audit-router-smoke-test-plan.json: smoke test plan for legacy artifact audit router extraction
- api-router/legacy-artifact-audit-router-extraction-readiness-gate.json: readiness gate for legacy artifact audit router extraction
- api-router/legacy-artifact-audit-router-extraction-api-contract.json: API contract for legacy artifact audit router extraction artifacts
- api-router/api-bootstrap-composition-runtime-extraction-record.json: runtime extraction record for API bootstrap composition
- api-router/api-bootstrap-composition-boundary-contract.json: boundary contract for the API bootstrap composition root
- api-router/api-bootstrap-composition-order-contract.json: explicit route registration order contract
- api-router/api-bootstrap-composition-smoke-test-plan.json: smoke test plan for API bootstrap composition
- api-router/api-bootstrap-composition-readiness-gate.json: readiness gate for API bootstrap composition
- api-router/api-bootstrap-composition-api-contract.json: API contract for API bootstrap composition artifacts
- api-router/api-integration-harness-runtime-plan.json: runtime plan for executable API integration testing
- api-router/api-integration-harness-route-coverage-matrix.json: router group coverage matrix for API integration testing
- api-router/api-integration-harness-auth-fixture-contract.json: test auth fixture and role boundary contract
- api-router/api-integration-harness-smoke-scenario-catalog.json: smoke scenario catalog for API integration testing
- api-router/api-integration-harness-assertion-policy.json: assertion policy for API integration tests
- api-router/api-integration-harness-ci-contract.json: CI contract for API integration harness execution
- api-router/api-integration-harness-readiness-gate.json: readiness gate for API integration harness implementation
- api-router/api-integration-harness-api-contract.json: API contract for API integration harness artifacts
- api-router/frontend-smoke-harness-runtime-plan.json: runtime plan for frontend static smoke testing
- api-router/frontend-smoke-harness-static-asset-contract.json: static asset contract for frontend smoke testing
- api-router/frontend-smoke-harness-ui-coverage-matrix.json: UI coverage matrix for frontend smoke testing
- api-router/frontend-smoke-harness-accessibility-smoke-plan.json: accessibility-oriented static smoke plan for the frontend
- api-router/frontend-smoke-harness-ci-contract.json: CI contract for frontend smoke testing
- api-router/frontend-smoke-harness-readiness-gate.json: readiness gate for frontend smoke testing
- api-router/frontend-smoke-harness-api-contract.json: API contract for frontend smoke harness artifacts
- api-router/connector-smoke-harness-runtime-plan.json: runtime plan for connector smoke testing
- api-router/connector-smoke-harness-coverage-matrix.json: connector coverage matrix for smoke testing
- api-router/connector-smoke-harness-environment-contract.json: environment contract for configured and fail-closed connector tests
- api-router/connector-smoke-harness-assertion-policy.json: assertion policy for connector smoke tests
- api-router/connector-smoke-harness-ci-contract.json: CI contract for connector smoke testing
- api-router/connector-smoke-harness-readiness-gate.json: readiness gate for connector smoke testing
- api-router/connector-smoke-harness-api-contract.json: API contract for connector smoke harness artifacts
- api-router/configured-connector-harness-runtime-plan.json: runtime plan for configured connector testing with local mocks
- api-router/configured-connector-harness-coverage-matrix.json: configured connector coverage matrix
- api-router/configured-connector-harness-mock-service-contract.json: mock service contract for configured connector testing
- api-router/configured-connector-harness-assertion-policy.json: assertion policy for configured connector tests
- api-router/configured-connector-harness-ci-contract.json: CI contract for configured connector testing
- api-router/configured-connector-harness-readiness-gate.json: readiness gate for configured connector testing
- api-router/configured-connector-harness-api-contract.json: API contract for configured connector harness artifacts
- api-router/neo4j-configured-harness-runtime-plan.json: runtime plan for conditional Neo4j configured testing
- api-router/neo4j-configured-harness-coverage-matrix.json: coverage matrix for conditional Neo4j configured testing
- api-router/neo4j-configured-harness-environment-contract.json: environment contract for Neo4j Bolt configured testing
- api-router/neo4j-configured-harness-assertion-policy.json: assertion policy for Neo4j configured testing
- api-router/neo4j-configured-harness-ci-contract.json: CI contract for Neo4j configured testing
- api-router/neo4j-configured-harness-readiness-gate.json: readiness gate for Neo4j configured testing
- api-router/neo4j-configured-harness-api-contract.json: API contract for Neo4j configured harness artifacts
- api-router/pilot-readiness-gate-runtime-plan.json: runtime plan for the pilot readiness gate
- api-router/pilot-readiness-gate-input-contract.json: input contract for pilot readiness aggregation
- api-router/pilot-readiness-gate-decision-policy.json: decision policy for pilot readiness aggregation
- api-router/pilot-readiness-gate-output-contract.json: output contract for pilot readiness aggregation
- api-router/pilot-readiness-gate-limitations.json: limitations disclosure for pilot readiness aggregation
- api-router/pilot-readiness-gate-ci-contract.json: CI contract for pilot readiness aggregation
- api-router/pilot-readiness-gate-readiness-gate.json: readiness gate for pilot readiness aggregation
- api-router/pilot-readiness-gate-api-contract.json: API contract for pilot readiness gate artifacts
- api-router/pilot-deployment-pack-runtime-plan.json: runtime plan for pilot deployment pack generation
- api-router/pilot-deployment-pack-checklist-contract.json: checklist contract for pilot deployment pack generation
- api-router/pilot-deployment-pack-operator-runbook-contract.json: operator runbook contract for pilot deployment pack generation
- api-router/pilot-deployment-pack-handover-contract.json: handover report contract for pilot deployment pack generation
- api-router/pilot-deployment-pack-limitations.json: limitations disclosure for pilot deployment pack generation
- api-router/pilot-deployment-pack-ci-contract.json: CI contract for pilot deployment pack generation
- api-router/pilot-deployment-pack-readiness-gate.json: readiness gate for pilot deployment pack generation
- api-router/pilot-deployment-pack-api-contract.json: API contract for pilot deployment pack artifacts
- api-router/pilot-rehearsal-pack-runtime-plan.json: runtime plan for pilot rehearsal pack generation
- api-router/pilot-rehearsal-pack-role-matrix.json: role matrix for pilot rehearsal
- api-router/pilot-rehearsal-pack-agenda-contract.json: agenda contract for pilot rehearsal
- api-router/pilot-rehearsal-pack-observation-contract.json: observation contract for pilot rehearsal
- api-router/pilot-rehearsal-pack-decision-policy.json: decision policy for pilot rehearsal
- api-router/pilot-rehearsal-pack-ci-contract.json: CI contract for pilot rehearsal pack generation
- api-router/pilot-rehearsal-pack-readiness-gate.json: readiness gate for pilot rehearsal pack generation
- api-router/pilot-rehearsal-pack-api-contract.json: API contract for pilot rehearsal pack artifacts
- api-router/pilot-rehearsal-execution-runtime-plan.json: runtime plan for pilot rehearsal execution preparation
- api-router/pilot-rehearsal-execution-session-brief-contract.json: session brief contract for pilot rehearsal execution
- api-router/pilot-rehearsal-execution-observation-workbook-contract.json: observation workbook contract for pilot rehearsal execution
- api-router/pilot-rehearsal-execution-acceptance-worksheet-contract.json: acceptance worksheet contract for pilot rehearsal execution
- api-router/pilot-rehearsal-execution-decision-policy.json: decision policy for pilot rehearsal execution
- api-router/pilot-rehearsal-execution-ci-contract.json: CI contract for pilot rehearsal execution
- api-router/pilot-rehearsal-execution-readiness-gate.json: readiness gate for pilot rehearsal execution
- api-router/pilot-rehearsal-execution-api-contract.json: API contract for pilot rehearsal execution artifacts
- api-router/pilot-dataset-execution-runtime-plan.json: runtime plan for pilot dataset execution
- api-router/pilot-dataset-execution-dataset-contract.json: dataset contract for pilot dataset execution
- api-router/pilot-dataset-execution-api-scenario-contract.json: API scenario contract for pilot dataset execution
- api-router/pilot-dataset-execution-evidence-summary-contract.json: evidence summary contract for pilot dataset execution
- api-router/pilot-dataset-execution-decision-policy.json: decision policy for pilot dataset execution
- api-router/pilot-dataset-execution-ci-contract.json: CI contract for pilot dataset execution
- api-router/pilot-dataset-execution-readiness-gate.json: readiness gate for pilot dataset execution
- api-router/pilot-dataset-execution-api-contract.json: API contract for pilot dataset execution artifacts
- api-router/pilot-evaluation-metrics-runtime-plan.json: runtime plan for pilot evaluation metrics aggregation
- api-router/pilot-evaluation-metrics-input-contract.json: input contract for pilot evaluation metrics aggregation
- api-router/pilot-evaluation-metrics-catalog.json: metric catalog for pilot evaluation
- api-router/pilot-evaluation-metrics-export-contract.json: export contract for pilot evaluation metrics
- api-router/pilot-evaluation-metrics-decision-policy.json: decision policy for pilot evaluation metrics
- api-router/pilot-evaluation-metrics-ci-contract.json: CI contract for pilot evaluation metrics
- api-router/pilot-evaluation-metrics-readiness-gate.json: readiness gate for pilot evaluation metrics
- api-router/pilot-evaluation-metrics-api-contract.json: API contract for pilot evaluation metrics artifacts
- api-router/pilot-observation-analysis-runtime-plan.json: runtime plan for pilot observation analysis
- api-router/pilot-observation-analysis-input-contract.json: input contract for pilot observation analysis
- api-router/pilot-observation-analysis-metric-catalog.json: metric catalog for pilot observation analysis
- api-router/pilot-observation-analysis-export-contract.json: export contract for pilot observation analysis
- api-router/pilot-observation-analysis-decision-policy.json: decision policy for pilot observation analysis
- api-router/pilot-observation-analysis-ci-contract.json: CI contract for pilot observation analysis
- api-router/pilot-observation-analysis-readiness-gate.json: readiness gate for pilot observation analysis
- api-router/pilot-observation-analysis-api-contract.json: API contract for pilot observation analysis artifacts
- api-router/pilot-participant-feedback-runtime-plan.json: runtime plan for pilot participant feedback analysis
- api-router/pilot-participant-feedback-input-contract.json: input contract for pilot participant feedback analysis
- api-router/pilot-participant-feedback-metric-catalog.json: metric catalog for pilot participant feedback analysis
- api-router/pilot-participant-feedback-export-contract.json: export contract for pilot participant feedback analysis
- api-router/pilot-participant-feedback-decision-policy.json: decision policy for pilot participant feedback analysis
- api-router/pilot-participant-feedback-ci-contract.json: CI contract for pilot participant feedback analysis
- api-router/pilot-participant-feedback-readiness-gate.json: readiness gate for pilot participant feedback analysis
- api-router/pilot-participant-feedback-api-contract.json: API contract for pilot participant feedback artifacts
- api-router/pilot-empirical-synthesis-runtime-plan.json: runtime plan for pilot empirical synthesis
- api-router/pilot-empirical-synthesis-input-contract.json: input contract for pilot empirical synthesis
- api-router/pilot-empirical-synthesis-metric-catalog.json: metric catalog for pilot empirical synthesis
- api-router/pilot-empirical-synthesis-threshold-policy.json: threshold policy for pilot empirical synthesis
- api-router/pilot-empirical-synthesis-export-contract.json: export contract for pilot empirical synthesis
- api-router/pilot-empirical-synthesis-decision-policy.json: decision policy for pilot empirical synthesis
- api-router/pilot-empirical-synthesis-ci-contract.json: CI contract for pilot empirical synthesis
- api-router/pilot-empirical-synthesis-readiness-gate.json: readiness gate for pilot empirical synthesis
- api-router/pilot-empirical-synthesis-api-contract.json: API contract for pilot empirical synthesis artifacts
- api-router/pilot-findings-report-runtime-plan.json: runtime plan for pilot findings report generation
- api-router/pilot-findings-report-input-contract.json: input contract for pilot findings report generation
- api-router/pilot-findings-report-claim-catalog.json: claim catalog for pilot findings reporting
- api-router/pilot-findings-report-limitation-contract.json: limitation contract for pilot findings reporting
- api-router/pilot-findings-report-export-contract.json: export contract for pilot findings reporting
- api-router/pilot-findings-report-decision-policy.json: decision policy for pilot findings reporting
- api-router/pilot-findings-report-ci-contract.json: CI contract for pilot findings reporting
- api-router/pilot-findings-report-readiness-gate.json: readiness gate for pilot findings reporting
- api-router/pilot-findings-report-api-contract.json: API contract for pilot findings report artifacts
- api-router/pilot-baseline-comparison-runtime-plan.json: runtime plan for pilot baseline comparison
- api-router/pilot-baseline-comparison-input-contract.json: input contract for pilot baseline comparison
- api-router/pilot-baseline-comparison-metric-catalog.json: metric catalog for pilot baseline comparison
- api-router/pilot-baseline-comparison-template-contract.json: template contract for pilot baseline observations
- api-router/pilot-baseline-comparison-export-contract.json: export contract for pilot baseline comparison
- api-router/pilot-baseline-comparison-decision-policy.json: decision policy for pilot baseline comparison
- api-router/pilot-baseline-comparison-ci-contract.json: CI contract for pilot baseline comparison
- api-router/pilot-baseline-comparison-readiness-gate.json: readiness gate for pilot baseline comparison
- api-router/pilot-baseline-comparison-api-contract.json: API contract for pilot baseline comparison artifacts
- api-router/pilot-study-dossier-runtime-plan.json: runtime plan for pilot study dossier generation
- api-router/pilot-study-dossier-input-contract.json: input contract for pilot study dossier generation
- api-router/pilot-study-dossier-section-catalog.json: section catalog for pilot study dossier generation
- api-router/pilot-study-dossier-metric-catalog.json: metric catalog for pilot study dossier generation
- api-router/pilot-study-dossier-limitation-policy.json: limitation policy for pilot study dossier generation
- api-router/pilot-study-dossier-export-contract.json: export contract for pilot study dossier generation
- api-router/pilot-study-dossier-decision-policy.json: decision policy for pilot study dossier generation
- api-router/pilot-study-dossier-ci-contract.json: CI contract for pilot study dossier generation
- api-router/pilot-study-dossier-readiness-gate.json: readiness gate for pilot study dossier generation
- api-router/pilot-study-dossier-api-contract.json: API contract for pilot study dossier artifacts
- api-router/pilot-manuscript-package-runtime-plan.json: runtime plan for pilot manuscript package generation
- api-router/pilot-manuscript-package-input-contract.json: input contract for pilot manuscript package generation
- api-router/pilot-manuscript-package-section-catalog.json: section catalog for pilot manuscript package generation
- api-router/pilot-manuscript-package-claim-catalog.json: claim catalog for pilot manuscript package generation
- api-router/pilot-manuscript-package-appendix-contract.json: appendix contract for pilot manuscript package generation
- api-router/pilot-manuscript-package-export-contract.json: export contract for pilot manuscript package generation
- api-router/pilot-manuscript-package-decision-policy.json: decision policy for pilot manuscript package generation
- api-router/pilot-manuscript-package-ci-contract.json: CI contract for pilot manuscript package generation
- api-router/pilot-manuscript-package-readiness-gate.json: readiness gate for pilot manuscript package generation
- api-router/pilot-manuscript-package-api-contract.json: API contract for pilot manuscript package artifacts
- api-router/pilot-conference-submission-package-runtime-plan.json: runtime plan for pilot conference submission package generation
- api-router/pilot-conference-submission-package-input-contract.json: input contract for pilot conference submission package generation
- api-router/pilot-conference-submission-package-title-contract.json: title contract for pilot conference submission package generation
- api-router/pilot-conference-submission-package-contribution-catalog.json: contribution catalog for pilot conference submission package generation
- api-router/pilot-conference-submission-package-reviewer-checklist-contract.json: reviewer checklist contract for pilot conference submission package generation
- api-router/pilot-conference-submission-package-export-contract.json: export contract for pilot conference submission package generation
- api-router/pilot-conference-submission-package-decision-policy.json: decision policy for pilot conference submission package generation
- api-router/pilot-conference-submission-package-ci-contract.json: CI contract for pilot conference submission package generation
- api-router/pilot-conference-submission-package-readiness-gate.json: readiness gate for pilot conference submission package generation
- api-router/pilot-conference-submission-package-api-contract.json: API contract for pilot conference submission package artifacts
- api-router/pilot-camera-ready-package-runtime-plan.json: runtime plan for pilot camera-ready package generation
- api-router/pilot-camera-ready-package-input-contract.json: input contract for pilot camera-ready package generation
- api-router/pilot-camera-ready-package-checklist-contract.json: checklist contract for pilot camera-ready package generation
- api-router/pilot-camera-ready-package-access-statement-contract.json: data/software access statement contract for pilot camera-ready package generation
- api-router/pilot-camera-ready-package-reproducibility-contract.json: reproducibility contract for pilot camera-ready package generation
- api-router/pilot-camera-ready-package-export-contract.json: export contract for pilot camera-ready package generation
- api-router/pilot-camera-ready-package-decision-policy.json: decision policy for pilot camera-ready package generation
- api-router/pilot-camera-ready-package-ci-contract.json: CI contract for pilot camera-ready package generation
- api-router/pilot-camera-ready-package-readiness-gate.json: readiness gate for pilot camera-ready package generation
- api-router/pilot-camera-ready-package-api-contract.json: API contract for pilot camera-ready package artifacts
- api-router/pilot-release-archive-package-runtime-plan.json: runtime plan for pilot release archive package generation
- api-router/pilot-release-archive-package-input-contract.json: input contract for pilot release archive package generation
- api-router/pilot-release-archive-package-manifest-contract.json: manifest contract for pilot release archive package generation
- api-router/pilot-release-archive-package-checklist-contract.json: checklist contract for pilot release archive package generation
- api-router/pilot-release-archive-package-export-contract.json: export contract for pilot release archive package generation
- api-router/pilot-release-archive-package-decision-policy.json: decision policy for pilot release archive package generation
- api-router/pilot-release-archive-package-ci-contract.json: CI contract for pilot release archive package generation
- api-router/pilot-release-archive-package-readiness-gate.json: readiness gate for pilot release archive package generation
- api-router/pilot-release-archive-package-api-contract.json: API contract for pilot release archive package artifacts
- api-router/pilot-repository-release-package-runtime-plan.json: runtime plan for pilot repository release package generation
- api-router/pilot-repository-release-package-input-contract.json: input contract for pilot repository release package generation
- api-router/pilot-repository-release-package-release-notes-contract.json: release notes contract for pilot repository release package generation
- api-router/pilot-repository-release-package-citation-metadata-contract.json: citation metadata contract for pilot repository release package generation
- api-router/pilot-repository-release-package-zenodo-metadata-contract.json: Zenodo metadata contract for pilot repository release package generation
- api-router/pilot-repository-release-package-checklist-contract.json: checklist contract for pilot repository release package generation
- api-router/pilot-repository-release-package-export-contract.json: export contract for pilot repository release package generation
- api-router/pilot-repository-release-package-decision-policy.json: decision policy for pilot repository release package generation
- api-router/pilot-repository-release-package-ci-contract.json: CI contract for pilot repository release package generation
- api-router/pilot-repository-release-package-readiness-gate.json: readiness gate for pilot repository release package generation
- api-router/pilot-repository-release-package-api-contract.json: API contract for pilot repository release package artifacts
- api-router/pilot-doi-deposit-package-runtime-plan.json: runtime plan for pilot DOI deposit package generation
- api-router/pilot-doi-deposit-package-input-contract.json: input contract for pilot DOI deposit package generation
- api-router/pilot-doi-deposit-package-metadata-contract.json: metadata contract for pilot DOI deposit package generation
- api-router/pilot-doi-deposit-package-citation-contract.json: citation contract for pilot DOI deposit package generation
- api-router/pilot-doi-deposit-package-checklist-contract.json: checklist contract for pilot DOI deposit package generation
- api-router/pilot-doi-deposit-package-export-contract.json: export contract for pilot DOI deposit package generation
- api-router/pilot-doi-deposit-package-decision-policy.json: decision policy for pilot DOI deposit package generation
- api-router/pilot-doi-deposit-package-ci-contract.json: CI contract for pilot DOI deposit package generation
- api-router/pilot-doi-deposit-package-readiness-gate.json: readiness gate for pilot DOI deposit package generation
- api-router/pilot-doi-deposit-package-api-contract.json: API contract for pilot DOI deposit package artifacts
- api-router/pilot-preservation-package-runtime-plan.json: runtime plan for pilot preservation package generation
- api-router/pilot-preservation-package-input-contract.json: input contract for pilot preservation package generation
- api-router/pilot-preservation-package-fair-contract.json: FAIR contract for pilot preservation package generation
- api-router/pilot-preservation-package-policy-contract.json: policy contract for pilot preservation package generation
- api-router/pilot-preservation-package-checklist-contract.json: checklist contract for pilot preservation package generation
- api-router/pilot-preservation-package-export-contract.json: export contract for pilot preservation package generation
- api-router/pilot-preservation-package-decision-policy.json: decision policy for pilot preservation package generation
- api-router/pilot-preservation-package-ci-contract.json: CI contract for pilot preservation package generation
- api-router/pilot-preservation-package-readiness-gate.json: readiness gate for pilot preservation package generation
- api-router/pilot-preservation-package-api-contract.json: API contract for pilot preservation package artifacts
- api-router/pilot-maintenance-package-runtime-plan.json: runtime plan for pilot maintenance package generation
- api-router/pilot-maintenance-package-input-contract.json: input contract for pilot maintenance package generation
- api-router/pilot-maintenance-package-schedule-contract.json: schedule contract for pilot maintenance package generation
- api-router/pilot-maintenance-package-escalation-contract.json: escalation contract for pilot maintenance package generation
- api-router/pilot-maintenance-package-checklist-contract.json: checklist contract for pilot maintenance package generation
- api-router/pilot-maintenance-package-export-contract.json: export contract for pilot maintenance package generation
- api-router/pilot-maintenance-package-decision-policy.json: decision policy for pilot maintenance package generation
- api-router/pilot-maintenance-package-ci-contract.json: CI contract for pilot maintenance package generation
- api-router/pilot-maintenance-package-readiness-gate.json: readiness gate for pilot maintenance package generation
- api-router/pilot-maintenance-package-api-contract.json: API contract for pilot maintenance package artifacts
- api-router/pilot-stewardship-review-package-runtime-plan.json: runtime plan for pilot stewardship review package generation
- api-router/pilot-stewardship-review-package-input-contract.json: input contract for pilot stewardship review package generation
- api-router/pilot-stewardship-review-package-issue-register-contract.json: issue register contract for pilot stewardship review package generation
- api-router/pilot-stewardship-review-package-role-contract.json: role contract for pilot stewardship review package generation
- api-router/pilot-stewardship-review-package-metric-contract.json: metric contract for pilot stewardship review package generation
- api-router/pilot-stewardship-review-package-export-contract.json: export contract for pilot stewardship review package generation
- api-router/pilot-stewardship-review-package-decision-policy.json: decision policy for pilot stewardship review package generation
- api-router/pilot-stewardship-review-package-ci-contract.json: CI contract for pilot stewardship review package generation
- api-router/pilot-stewardship-review-package-readiness-gate.json: readiness gate for pilot stewardship review package generation
- api-router/pilot-stewardship-review-package-api-contract.json: API contract for pilot stewardship review package artifacts
- api-router/pilot-governance-handover-package-runtime-plan.json: runtime plan for pilot governance handover package generation
- api-router/pilot-governance-handover-package-input-contract.json: input contract for pilot governance handover package generation
- api-router/pilot-governance-handover-package-dashboard-contract.json: dashboard contract for pilot governance handover package generation
- api-router/pilot-governance-handover-package-role-contract.json: role contract for pilot governance handover package generation
- api-router/pilot-governance-handover-package-calendar-contract.json: calendar contract for pilot governance handover package generation
- api-router/pilot-governance-handover-package-runbook-contract.json: runbook contract for pilot governance handover package generation
- api-router/pilot-governance-handover-package-export-contract.json: export contract for pilot governance handover package generation
- api-router/pilot-governance-handover-package-decision-policy.json: decision policy for pilot governance handover package generation
- api-router/pilot-governance-handover-package-ci-contract.json: CI contract for pilot governance handover package generation
- api-router/pilot-governance-handover-package-readiness-gate.json: readiness gate for pilot governance handover package generation
- api-router/pilot-governance-handover-package-api-contract.json: API contract for pilot governance handover package artifacts
- api-router/pilot-operational-launch-package-runtime-plan.json: runtime plan for pilot operational launch package generation
- api-router/pilot-operational-launch-package-input-contract.json: input contract for pilot operational launch package generation
- api-router/pilot-operational-launch-package-owner-contract.json: owner contract for pilot operational launch package generation
- api-router/pilot-operational-launch-package-agenda-contract.json: agenda contract for pilot operational launch package generation
- api-router/pilot-operational-launch-package-ninety-day-plan-contract.json: 90-day plan contract for pilot operational launch package generation
- api-router/pilot-operational-launch-package-export-contract.json: export contract for pilot operational launch package generation
- api-router/pilot-operational-launch-package-decision-policy.json: decision policy for pilot operational launch package generation
- api-router/pilot-operational-launch-package-ci-contract.json: CI contract for pilot operational launch package generation
- api-router/pilot-operational-launch-package-readiness-gate.json: readiness gate for pilot operational launch package generation
- api-router/pilot-operational-launch-package-api-contract.json: API contract for pilot operational launch package artifacts
- api-router/pilot-system-consolidation-package-runtime-plan.json: runtime plan for pilot system consolidation package generation
- api-router/pilot-system-consolidation-package-input-contract.json: input contract for pilot system consolidation package generation
- api-router/pilot-system-consolidation-package-architecture-contract.json: architecture contract for pilot system consolidation package generation
- api-router/pilot-system-consolidation-package-script-grouping-contract.json: script grouping contract for pilot system consolidation package generation
- api-router/pilot-system-consolidation-package-core-boundary-contract.json: core boundary contract for pilot system consolidation package generation
- api-router/pilot-system-consolidation-package-readiness-contract.json: readiness contract for pilot system consolidation package generation
- api-router/pilot-system-consolidation-package-artifact-audit-contract.json: artifact audit contract for pilot system consolidation package generation
- api-router/pilot-system-consolidation-package-export-contract.json: export contract for pilot system consolidation package generation
- api-router/pilot-system-consolidation-package-decision-policy.json: decision policy for pilot system consolidation package generation
- api-router/pilot-system-consolidation-package-ci-contract.json: CI contract for pilot system consolidation package generation
- api-router/pilot-system-consolidation-package-readiness-gate.json: readiness gate for pilot system consolidation package generation
- api-router/pilot-system-consolidation-package-api-contract.json: API contract for pilot system consolidation package artifacts
- api-router/pilot-research-writing-package-runtime-plan.json: runtime plan for pilot research writing package generation
- api-router/pilot-research-writing-package-input-contract.json: input contract for pilot research writing package generation
- api-router/pilot-research-writing-package-narrative-contract.json: narrative contract for pilot research writing package generation
- api-router/pilot-research-writing-package-section-contract.json: section contract for pilot research writing package generation
- api-router/pilot-research-writing-package-boundary-contract.json: contribution boundary contract for pilot research writing package generation
- api-router/pilot-research-writing-package-support-layer-contract.json: support layer contract for pilot research writing package generation
- api-router/pilot-research-writing-package-export-contract.json: export contract for pilot research writing package generation
- api-router/pilot-research-writing-package-decision-policy.json: decision policy for pilot research writing package generation
- api-router/pilot-research-writing-package-ci-contract.json: CI contract for pilot research writing package generation
- api-router/pilot-research-writing-package-readiness-gate.json: readiness gate for pilot research writing package generation
- api-router/pilot-research-writing-package-api-contract.json: API contract for pilot research writing package artifacts
- api-router/pilot-empirical-study-execution-package-runtime-plan.json: runtime plan for pilot empirical study execution package generation
- api-router/pilot-empirical-study-execution-package-input-contract.json: input contract for pilot empirical study execution package generation
- api-router/pilot-empirical-study-execution-package-study-design-contract.json: study design contract for pilot empirical study execution package generation
- api-router/pilot-empirical-study-execution-package-metric-contract.json: metric contract for pilot empirical study execution package generation
- api-router/pilot-empirical-study-execution-package-task-protocol-contract.json: task protocol contract for pilot empirical study execution package generation
- api-router/pilot-empirical-study-execution-package-analysis-plan-contract.json: analysis plan contract for pilot empirical study execution package generation
- api-router/pilot-empirical-study-execution-package-export-contract.json: export contract for pilot empirical study execution package generation
- api-router/pilot-empirical-study-execution-package-decision-policy.json: decision policy for pilot empirical study execution package generation
- api-router/pilot-empirical-study-execution-package-ci-contract.json: CI contract for pilot empirical study execution package generation
- api-router/pilot-empirical-study-execution-package-readiness-gate.json: readiness gate for pilot empirical study execution package generation
- api-router/pilot-empirical-study-execution-package-api-contract.json: API contract for pilot empirical study execution package artifacts
- api-router/pilot-empirical-analysis-package-runtime-plan.json: runtime plan for pilot empirical analysis package generation
- api-router/pilot-empirical-analysis-package-input-contract.json: input contract for pilot empirical analysis package generation
- api-router/pilot-empirical-analysis-package-kpi-contract.json: KPI contract for pilot empirical analysis package generation
- api-router/pilot-empirical-analysis-package-comparison-contract.json: comparison contract for pilot empirical analysis package generation
- api-router/pilot-empirical-analysis-package-missing-data-contract.json: missing-data contract for pilot empirical analysis package generation
- api-router/pilot-empirical-analysis-package-validity-contract.json: validity contract for pilot empirical analysis package generation
- api-router/pilot-empirical-analysis-package-export-contract.json: export contract for pilot empirical analysis package generation
- api-router/pilot-empirical-analysis-package-decision-policy.json: decision policy for pilot empirical analysis package generation
- api-router/pilot-empirical-analysis-package-ci-contract.json: CI contract for pilot empirical analysis package generation
- api-router/pilot-empirical-analysis-package-readiness-gate.json: readiness gate for pilot empirical analysis package generation
- api-router/pilot-empirical-analysis-package-api-contract.json: API contract for pilot empirical analysis package artifacts
- api-router/pilot-empirical-results-computation-package-runtime-plan.json: runtime plan for pilot empirical results computation package generation
- api-router/pilot-empirical-results-computation-package-input-contract.json: input contract for pilot empirical results computation package generation
- api-router/pilot-empirical-results-computation-package-data-quality-contract.json: data quality contract for pilot empirical results computation package generation
- api-router/pilot-empirical-results-computation-package-kpi-computation-contract.json: KPI computation contract for pilot empirical results computation package generation
- api-router/pilot-empirical-results-computation-package-interpretation-contract.json: interpretation contract for pilot empirical results computation package generation
- api-router/pilot-empirical-results-computation-package-export-contract.json: export contract for pilot empirical results computation package generation
- api-router/pilot-empirical-results-computation-package-decision-policy.json: decision policy for pilot empirical results computation package generation
- api-router/pilot-empirical-results-computation-package-ci-contract.json: CI contract for pilot empirical results computation package generation
- api-router/pilot-empirical-results-computation-package-readiness-gate.json: readiness gate for pilot empirical results computation package generation
- api-router/pilot-empirical-results-computation-package-api-contract.json: API contract for pilot empirical results computation package artifacts
- api-router/pilot-empirical-results-reporting-package-runtime-plan.json: runtime plan for pilot empirical results reporting package generation
- api-router/pilot-empirical-results-reporting-package-input-contract.json: input contract for pilot empirical results reporting package generation
- api-router/pilot-empirical-results-reporting-package-narrative-contract.json: narrative contract for pilot empirical results reporting package generation
- api-router/pilot-empirical-results-reporting-package-claim-guard-contract.json: claim guard contract for pilot empirical results reporting package generation
- api-router/pilot-empirical-results-reporting-package-table-contract.json: table contract for pilot empirical results reporting package generation
- api-router/pilot-empirical-results-reporting-package-discussion-contract.json: discussion contract for pilot empirical results reporting package generation
- api-router/pilot-empirical-results-reporting-package-export-contract.json: export contract for pilot empirical results reporting package generation
- api-router/pilot-empirical-results-reporting-package-decision-policy.json: decision policy for pilot empirical results reporting package generation
- api-router/pilot-empirical-results-reporting-package-ci-contract.json: CI contract for pilot empirical results reporting package generation
- api-router/pilot-empirical-results-reporting-package-readiness-gate.json: readiness gate for pilot empirical results reporting package generation
- api-router/pilot-empirical-results-reporting-package-api-contract.json: API contract for pilot empirical results reporting package artifacts
- api-router/pilot-empirical-data-publication-package-runtime-plan.json: runtime plan for pilot empirical data publication package generation
- api-router/pilot-empirical-data-publication-package-input-contract.json: input contract for pilot empirical data publication package generation
- api-router/pilot-empirical-data-publication-package-codebook-contract.json: codebook contract for pilot empirical data publication package generation
- api-router/pilot-empirical-data-publication-package-anonymization-contract.json: anonymization contract for pilot empirical data publication package generation
- api-router/pilot-empirical-data-publication-package-manifest-contract.json: manifest contract for pilot empirical data publication package generation
- api-router/pilot-empirical-data-publication-package-replication-contract.json: replication contract for pilot empirical data publication package generation
- api-router/pilot-empirical-data-publication-package-license-contract.json: license contract for pilot empirical data publication package generation
- api-router/pilot-empirical-data-publication-package-export-contract.json: export contract for pilot empirical data publication package generation
- api-router/pilot-empirical-data-publication-package-decision-policy.json: decision policy for pilot empirical data publication package generation
- api-router/pilot-empirical-data-publication-package-ci-contract.json: CI contract for pilot empirical data publication package generation
- api-router/pilot-empirical-data-publication-package-readiness-gate.json: readiness gate for pilot empirical data publication package generation
- api-router/pilot-empirical-data-publication-package-api-contract.json: API contract for pilot empirical data publication package artifacts
- api-router/pilot-empirical-repository-deposit-package-runtime-plan.json: runtime plan for pilot empirical repository deposit package generation
- api-router/pilot-empirical-repository-deposit-package-input-contract.json: input contract for pilot empirical repository deposit package generation
- api-router/pilot-empirical-repository-deposit-package-metadata-contract.json: metadata contract for pilot empirical repository deposit package generation
- api-router/pilot-empirical-repository-deposit-package-access-contract.json: access contract for pilot empirical repository deposit package generation
- api-router/pilot-empirical-repository-deposit-package-file-inventory-contract.json: file inventory contract for pilot empirical repository deposit package generation
- api-router/pilot-empirical-repository-deposit-package-citation-contract.json: citation contract for pilot empirical repository deposit package generation
- api-router/pilot-empirical-repository-deposit-package-export-contract.json: export contract for pilot empirical repository deposit package generation
- api-router/pilot-empirical-repository-deposit-package-decision-policy.json: decision policy for pilot empirical repository deposit package generation
- api-router/pilot-empirical-repository-deposit-package-ci-contract.json: CI contract for pilot empirical repository deposit package generation
- api-router/pilot-empirical-repository-deposit-package-readiness-gate.json: readiness gate for pilot empirical repository deposit package generation
- api-router/pilot-empirical-repository-deposit-package-api-contract.json: API contract for pilot empirical repository deposit package artifacts
- api-router/pilot-empirical-data-availability-package-runtime-plan.json: runtime plan for pilot empirical data availability package generation
- api-router/pilot-empirical-data-availability-package-input-contract.json: input contract for pilot empirical data availability package generation
- api-router/pilot-empirical-data-availability-package-statement-contract.json: statement contract for pilot empirical data availability package generation
- api-router/pilot-empirical-data-availability-package-supplement-contract.json: supplementary materials contract for pilot empirical data availability package generation
- api-router/pilot-empirical-data-availability-package-reviewer-access-contract.json: reviewer access contract for pilot empirical data availability package generation
- api-router/pilot-empirical-data-availability-package-citation-contract.json: citation contract for pilot empirical data availability package generation
- api-router/pilot-empirical-data-availability-package-export-contract.json: export contract for pilot empirical data availability package generation
- api-router/pilot-empirical-data-availability-package-decision-policy.json: decision policy for pilot empirical data availability package generation
- api-router/pilot-empirical-data-availability-package-ci-contract.json: CI contract for pilot empirical data availability package generation
- api-router/pilot-empirical-data-availability-package-readiness-gate.json: readiness gate for pilot empirical data availability package generation
- api-router/pilot-empirical-data-availability-package-api-contract.json: API contract for pilot empirical data availability package artifacts
- api-router/pilot-empirical-manuscript-integration-package-runtime-plan.json: runtime plan for pilot empirical manuscript integration package generation
- api-router/pilot-empirical-manuscript-integration-package-input-contract.json: input contract for pilot empirical manuscript integration package generation
- api-router/pilot-empirical-manuscript-integration-package-section-contract.json: section contract for pilot empirical manuscript integration package generation
- api-router/pilot-empirical-manuscript-integration-package-supplement-map-contract.json: supplement map contract for pilot empirical manuscript integration package generation
- api-router/pilot-empirical-manuscript-integration-package-overclaim-contract.json: overclaim contract for pilot empirical manuscript integration package generation
- api-router/pilot-empirical-manuscript-integration-package-export-contract.json: export contract for pilot empirical manuscript integration package generation
- api-router/pilot-empirical-manuscript-integration-package-decision-policy.json: decision policy for pilot empirical manuscript integration package generation
- api-router/pilot-empirical-manuscript-integration-package-ci-contract.json: CI contract for pilot empirical manuscript integration package generation
- api-router/pilot-empirical-manuscript-integration-package-readiness-gate.json: readiness gate for pilot empirical manuscript integration package generation
- api-router/pilot-empirical-manuscript-integration-package-api-contract.json: API contract for pilot empirical manuscript integration package artifacts
- api-router/pilot-empirical-submission-readiness-package-runtime-plan.json: runtime plan for pilot empirical submission readiness package generation
- api-router/pilot-empirical-submission-readiness-package-input-contract.json: input contract for pilot empirical submission readiness package generation
- api-router/pilot-empirical-submission-readiness-package-metadata-contract.json: metadata contract for pilot empirical submission readiness package generation
- api-router/pilot-empirical-submission-readiness-package-artifact-manifest-contract.json: artifact manifest contract for pilot empirical submission readiness package generation
- api-router/pilot-empirical-submission-readiness-package-blinding-contract.json: blinding contract for pilot empirical submission readiness package generation
- api-router/pilot-empirical-submission-readiness-package-risk-contract.json: risk contract for pilot empirical submission readiness package generation
- api-router/pilot-empirical-submission-readiness-package-export-contract.json: export contract for pilot empirical submission readiness package generation
- api-router/pilot-empirical-submission-readiness-package-decision-policy.json: decision policy for pilot empirical submission readiness package generation
- api-router/pilot-empirical-submission-readiness-package-ci-contract.json: CI contract for pilot empirical submission readiness package generation
- api-router/pilot-empirical-submission-readiness-package-readiness-gate.json: readiness gate for pilot empirical submission readiness package generation
- api-router/pilot-empirical-submission-readiness-package-api-contract.json: API contract for pilot empirical submission readiness package artifacts
- api-router/pilot-empirical-final-submission-archive-package-runtime-plan.json: runtime plan for pilot empirical final submission archive package generation
- api-router/pilot-empirical-final-submission-archive-package-input-contract.json: input contract for pilot empirical final submission archive package generation
- api-router/pilot-empirical-final-submission-archive-package-inventory-contract.json: inventory contract for pilot empirical final submission archive package generation
- api-router/pilot-empirical-final-submission-archive-package-portal-metadata-contract.json: portal metadata contract for pilot empirical final submission archive package generation
- api-router/pilot-empirical-final-submission-archive-package-upload-gate-contract.json: upload gate contract for pilot empirical final submission archive package generation
- api-router/pilot-empirical-final-submission-archive-package-checksum-contract.json: checksum contract for pilot empirical final submission archive package generation
- api-router/pilot-empirical-final-submission-archive-package-export-contract.json: export contract for pilot empirical final submission archive package generation
- api-router/pilot-empirical-final-submission-archive-package-decision-policy.json: decision policy for pilot empirical final submission archive package generation
- api-router/pilot-empirical-final-submission-archive-package-ci-contract.json: CI contract for pilot empirical final submission archive package generation
- api-router/pilot-empirical-final-submission-archive-package-readiness-gate.json: readiness gate for pilot empirical final submission archive package generation
- api-router/pilot-empirical-final-submission-archive-package-api-contract.json: API contract for pilot empirical final submission archive package artifacts
- api-router/pilot-empirical-review-response-package-runtime-plan.json: runtime plan for pilot empirical review response package generation
- api-router/pilot-empirical-review-response-package-input-contract.json: input contract for pilot empirical review response package generation
- api-router/pilot-empirical-review-response-package-matrix-contract.json: reviewer matrix contract for pilot empirical review response package generation
- api-router/pilot-empirical-review-response-package-camera-ready-contract.json: camera-ready contract for pilot empirical review response package generation
- api-router/pilot-empirical-review-response-package-principles-contract.json: response principles contract for pilot empirical review response package generation
- api-router/pilot-empirical-review-response-package-risk-contract.json: risk contract for pilot empirical review response package generation
- api-router/pilot-empirical-review-response-package-export-contract.json: export contract for pilot empirical review response package generation
- api-router/pilot-empirical-review-response-package-decision-policy.json: decision policy for pilot empirical review response package generation
- api-router/pilot-empirical-review-response-package-ci-contract.json: CI contract for pilot empirical review response package generation
- api-router/pilot-empirical-review-response-package-readiness-gate.json: readiness gate for pilot empirical review response package generation
- api-router/pilot-empirical-review-response-package-api-contract.json: API contract for pilot empirical review response package artifacts
- api-router/pilot-empirical-camera-ready-package-runtime-plan.json: runtime plan for pilot empirical camera-ready package generation
- api-router/pilot-empirical-camera-ready-package-input-contract.json: input contract for pilot empirical camera-ready package generation
- api-router/pilot-empirical-camera-ready-package-response-integration-contract.json: response integration contract for pilot empirical camera-ready package generation
- api-router/pilot-empirical-camera-ready-package-change-log-contract.json: change log contract for pilot empirical camera-ready package generation
- api-router/pilot-empirical-camera-ready-package-doi-repository-contract.json: DOI and repository contract for pilot empirical camera-ready package generation
- api-router/pilot-empirical-camera-ready-package-supplement-sync-contract.json: supplement sync contract for pilot empirical camera-ready package generation
- api-router/pilot-empirical-camera-ready-package-export-contract.json: export contract for pilot empirical camera-ready package generation
- api-router/pilot-empirical-camera-ready-package-decision-policy.json: decision policy for pilot empirical camera-ready package generation
- api-router/pilot-empirical-camera-ready-package-ci-contract.json: CI contract for pilot empirical camera-ready package generation
- api-router/pilot-empirical-camera-ready-package-readiness-gate.json: readiness gate for pilot empirical camera-ready package generation
- api-router/pilot-empirical-camera-ready-package-api-contract.json: API contract for pilot empirical camera-ready package artifacts
- api-router/pilot-empirical-publication-release-package-runtime-plan.json: runtime plan for pilot empirical publication release package generation
- api-router/pilot-empirical-publication-release-package-input-contract.json: input contract for pilot empirical publication release package generation
- api-router/pilot-empirical-publication-release-package-identifier-contract.json: identifier contract for pilot empirical publication release package generation
- api-router/pilot-empirical-publication-release-package-citation-sync-contract.json: citation synchronization contract for pilot empirical publication release package generation
- api-router/pilot-empirical-publication-release-package-artifact-sync-contract.json: artifact synchronization contract for pilot empirical publication release package generation
- api-router/pilot-empirical-publication-release-package-release-notes-contract.json: release notes contract for pilot empirical publication release package generation
- api-router/pilot-empirical-publication-release-package-export-contract.json: export contract for pilot empirical publication release package generation
- api-router/pilot-empirical-publication-release-package-decision-policy.json: decision policy for pilot empirical publication release package generation
- api-router/pilot-empirical-publication-release-package-ci-contract.json: CI contract for pilot empirical publication release package generation
- api-router/pilot-empirical-publication-release-package-readiness-gate.json: readiness gate for pilot empirical publication release package generation
- api-router/pilot-empirical-publication-release-package-api-contract.json: API contract for pilot empirical publication release package artifacts
- api-router/pilot-empirical-post-publication-monitoring-package-runtime-plan.json: runtime plan for pilot empirical post-publication monitoring package generation
- api-router/pilot-empirical-post-publication-monitoring-package-input-contract.json: input contract for pilot empirical post-publication monitoring package generation
- api-router/pilot-empirical-post-publication-monitoring-package-monitoring-plan-contract.json: monitoring plan contract for pilot empirical post-publication monitoring package generation
- api-router/pilot-empirical-post-publication-monitoring-package-metrics-contract.json: metrics contract for pilot empirical post-publication monitoring package generation
- api-router/pilot-empirical-post-publication-monitoring-package-dissemination-contract.json: dissemination contract for pilot empirical post-publication monitoring package generation
- api-router/pilot-empirical-post-publication-monitoring-package-errata-contract.json: errata contract for pilot empirical post-publication monitoring package generation
- api-router/pilot-empirical-post-publication-monitoring-package-export-contract.json: export contract for pilot empirical post-publication monitoring package generation
- api-router/pilot-empirical-post-publication-monitoring-package-decision-policy.json: decision policy for pilot empirical post-publication monitoring package generation
- api-router/pilot-empirical-post-publication-monitoring-package-ci-contract.json: CI contract for pilot empirical post-publication monitoring package generation
- api-router/pilot-empirical-post-publication-monitoring-package-readiness-gate.json: readiness gate for pilot empirical post-publication monitoring package generation
- api-router/pilot-empirical-post-publication-monitoring-package-api-contract.json: API contract for pilot empirical post-publication monitoring package artifacts
- api-router/pilot-empirical-impact-evidence-package-runtime-plan.json: runtime plan for pilot empirical impact evidence package generation
- api-router/pilot-empirical-impact-evidence-package-input-contract.json: input contract for pilot empirical impact evidence package generation
- api-router/pilot-empirical-impact-evidence-package-class-contract.json: evidence class contract for pilot empirical impact evidence package generation
- api-router/pilot-empirical-impact-evidence-package-observation-contract.json: observation contract for pilot empirical impact evidence package generation
- api-router/pilot-empirical-impact-evidence-package-narrative-guard-contract.json: narrative guard contract for pilot empirical impact evidence package generation
- api-router/pilot-empirical-impact-evidence-package-export-contract.json: export contract for pilot empirical impact evidence package generation
- api-router/pilot-empirical-impact-evidence-package-decision-policy.json: decision policy for pilot empirical impact evidence package generation
- api-router/pilot-empirical-impact-evidence-package-ci-contract.json: CI contract for pilot empirical impact evidence package generation
- api-router/pilot-empirical-impact-evidence-package-readiness-gate.json: readiness gate for pilot empirical impact evidence package generation
- api-router/pilot-empirical-impact-evidence-package-api-contract.json: API contract for pilot empirical impact evidence package artifacts
- api-router/pilot-empirical-impact-report-package-runtime-plan.json: runtime plan for pilot empirical impact report package generation
- api-router/pilot-empirical-impact-report-package-input-contract.json: input contract for pilot empirical impact report package generation
- api-router/pilot-empirical-impact-report-package-section-contract.json: section contract for pilot empirical impact report package generation
- api-router/pilot-empirical-impact-report-package-summary-contract.json: summary contract for pilot empirical impact report package generation
- api-router/pilot-empirical-impact-report-package-claim-limit-contract.json: claim limit contract for pilot empirical impact report package generation
- api-router/pilot-empirical-impact-report-package-export-contract.json: export contract for pilot empirical impact report package generation
- api-router/pilot-empirical-impact-report-package-decision-policy.json: decision policy for pilot empirical impact report package generation
- api-router/pilot-empirical-impact-report-package-ci-contract.json: CI contract for pilot empirical impact report package generation
- api-router/pilot-empirical-impact-report-package-readiness-gate.json: readiness gate for pilot empirical impact report package generation
- api-router/pilot-empirical-impact-report-package-api-contract.json: API contract for pilot empirical impact report package artifacts
- api-router/pilot-empirical-long-term-stewardship-package-runtime-plan.json: runtime plan for pilot empirical long-term stewardship package generation
- api-router/pilot-empirical-long-term-stewardship-package-input-contract.json: input contract for pilot empirical long-term stewardship package generation
- api-router/pilot-empirical-long-term-stewardship-package-schedule-contract.json: schedule contract for pilot empirical long-term stewardship package generation
- api-router/pilot-empirical-long-term-stewardship-package-preservation-contract.json: preservation contract for pilot empirical long-term stewardship package generation
- api-router/pilot-empirical-long-term-stewardship-package-rerun-contract.json: rerun contract for pilot empirical long-term stewardship package generation
- api-router/pilot-empirical-long-term-stewardship-package-maintenance-contract.json: maintenance contract for pilot empirical long-term stewardship package generation
- api-router/pilot-empirical-long-term-stewardship-package-export-contract.json: export contract for pilot empirical long-term stewardship package generation
- api-router/pilot-empirical-long-term-stewardship-package-decision-policy.json: decision policy for pilot empirical long-term stewardship package generation
- api-router/pilot-empirical-long-term-stewardship-package-ci-contract.json: CI contract for pilot empirical long-term stewardship package generation
- api-router/pilot-empirical-long-term-stewardship-package-readiness-gate.json: readiness gate for pilot empirical long-term stewardship package generation
- api-router/pilot-empirical-long-term-stewardship-package-api-contract.json: API contract for pilot empirical long-term stewardship package artifacts
- api-router/full-system-readiness-report-runtime-plan.json: runtime plan for full-system readiness report generation
- api-router/full-system-readiness-report-input-contract.json: input contract for full-system readiness report generation
- api-router/full-system-readiness-report-layer-map-contract.json: layer map contract for full-system readiness report generation
- api-router/full-system-readiness-report-research-core-contract.json: research core contract for full-system readiness report generation
- api-router/full-system-readiness-report-script-inventory-contract.json: script inventory contract for full-system readiness report generation
- api-router/full-system-readiness-report-artifact-review-contract.json: artifact review contract for full-system readiness report generation
- api-router/full-system-readiness-report-minimal-pipeline-contract.json: minimal pipeline contract for full-system readiness report generation
- api-router/full-system-readiness-report-export-contract.json: export contract for full-system readiness report generation
- api-router/full-system-readiness-report-decision-policy.json: decision policy for full-system readiness report generation
- api-router/full-system-readiness-report-ci-contract.json: CI contract for full-system readiness report generation
- api-router/full-system-readiness-report-readiness-gate.json: readiness gate for full-system readiness report generation
- api-router/full-system-readiness-report-api-contract.json: API contract for full-system readiness report artifacts
- api-router/architecture-narrative-package-runtime-plan.json: runtime plan for architecture narrative package generation
- api-router/architecture-narrative-package-input-contract.json: input contract for architecture narrative package generation
- api-router/architecture-narrative-package-narrative-contract.json: narrative contract for architecture narrative package generation
- api-router/architecture-narrative-package-diagram-contract.json: diagram contract for architecture narrative package generation
- api-router/architecture-narrative-package-methods-text-contract.json: methods text contract for architecture narrative package generation
- api-router/architecture-narrative-package-reviewer-explanation-contract.json: reviewer explanation contract for architecture narrative package generation
- api-router/architecture-narrative-package-export-contract.json: export contract for architecture narrative package generation
- api-router/architecture-narrative-package-decision-policy.json: decision policy for architecture narrative package generation
- api-router/architecture-narrative-package-ci-contract.json: CI contract for architecture narrative package generation
- api-router/architecture-narrative-package-readiness-gate.json: readiness gate for architecture narrative package generation
- api-router/architecture-narrative-package-api-contract.json: API contract for architecture narrative package artifacts
- api-router/research-core-extraction-package-runtime-plan.json: runtime plan for research core extraction package generation
- api-router/research-core-extraction-package-input-contract.json: input contract for research core extraction package generation
- api-router/research-core-extraction-package-core-component-contract.json: core component contract for research core extraction package generation
- api-router/research-core-extraction-package-script-set-contract.json: script set contract for research core extraction package generation
- api-router/research-core-extraction-package-artifact-set-contract.json: artifact set contract for research core extraction package generation
- api-router/research-core-extraction-package-boundary-contract.json: boundary contract for research core extraction package generation
- api-router/research-core-extraction-package-export-contract.json: export contract for research core extraction package generation
- api-router/research-core-extraction-package-decision-policy.json: decision policy for research core extraction package generation
- api-router/research-core-extraction-package-ci-contract.json: CI contract for research core extraction package generation
- api-router/research-core-extraction-package-readiness-gate.json: readiness gate for research core extraction package generation
- api-router/research-core-extraction-package-api-contract.json: API contract for research core extraction package artifacts
- api-router/research-core-distribution-package-runtime-plan.json: runtime plan for research core distribution package generation
- api-router/research-core-distribution-package-input-contract.json: input contract for research core distribution package generation
- api-router/research-core-distribution-package-manifest-contract.json: manifest contract for research core distribution package generation
- api-router/research-core-distribution-package-architecture-table-contract.json: architecture table contract for research core distribution package generation
- api-router/research-core-distribution-package-reproducibility-contract.json: reproducibility contract for research core distribution package generation
- api-router/research-core-distribution-package-boundary-contract.json: boundary contract for research core distribution package generation
- api-router/research-core-distribution-package-export-contract.json: export contract for research core distribution package generation
- api-router/research-core-distribution-package-decision-policy.json: decision policy for research core distribution package generation
- api-router/research-core-distribution-package-ci-contract.json: CI contract for research core distribution package generation
- api-router/research-core-distribution-package-readiness-gate.json: readiness gate for research core distribution package generation
- api-router/research-core-distribution-package-api-contract.json: API contract for research core distribution package artifacts
- api-router/research-core-reviewer-handoff-package-runtime-plan.json: runtime plan for research core reviewer handoff package generation
- api-router/research-core-reviewer-handoff-package-input-contract.json: input contract for research core reviewer handoff package generation
- api-router/research-core-reviewer-handoff-package-file-index-contract.json: file index contract for research core reviewer handoff package generation
- api-router/research-core-reviewer-handoff-package-command-contract.json: command contract for research core reviewer handoff package generation
- api-router/research-core-reviewer-handoff-package-evidence-map-contract.json: evidence map contract for research core reviewer handoff package generation
- api-router/research-core-reviewer-handoff-package-scope-guard-contract.json: scope guard contract for research core reviewer handoff package generation
- api-router/research-core-reviewer-handoff-package-export-contract.json: export contract for research core reviewer handoff package generation
- api-router/research-core-reviewer-handoff-package-decision-policy.json: decision policy for research core reviewer handoff package generation
- api-router/research-core-reviewer-handoff-package-ci-contract.json: CI contract for research core reviewer handoff package generation
- api-router/research-core-reviewer-handoff-package-readiness-gate.json: readiness gate for research core reviewer handoff package generation
- api-router/research-core-reviewer-handoff-package-api-contract.json: API contract for research core reviewer handoff package artifacts
- api-router/research-core-release-capsule-package-runtime-plan.json: runtime plan for research core release capsule package generation
- api-router/research-core-release-capsule-package-input-contract.json: input contract for research core release capsule package generation
- api-router/research-core-release-capsule-package-manifest-contract.json: manifest contract for research core release capsule package generation
- api-router/research-core-release-capsule-package-integrity-contract.json: integrity contract for research core release capsule package generation
- api-router/research-core-release-capsule-package-citation-contract.json: citation contract for research core release capsule package generation
- api-router/research-core-release-capsule-package-sharing-contract.json: sharing contract for research core release capsule package generation
- api-router/research-core-release-capsule-package-export-contract.json: export contract for research core release capsule package generation
- api-router/research-core-release-capsule-package-decision-policy.json: decision policy for research core release capsule package generation
- api-router/research-core-release-capsule-package-ci-contract.json: CI contract for research core release capsule package generation
- api-router/research-core-release-capsule-package-readiness-gate.json: readiness gate for research core release capsule package generation
- api-router/research-core-release-capsule-package-api-contract.json: API contract for research core release capsule package artifacts
- api-router/research-core-traceability-matrix-package-runtime-plan.json: runtime plan for research core traceability matrix package generation
- api-router/research-core-traceability-matrix-package-input-contract.json: input contract for research core traceability matrix package generation
- api-router/research-core-traceability-matrix-package-claim-contract.json: claim contract for research core traceability matrix package generation
- api-router/research-core-traceability-matrix-package-command-contract.json: command contract for research core traceability matrix package generation
- api-router/research-core-traceability-matrix-package-provenance-contract.json: provenance contract for research core traceability matrix package generation
- api-router/research-core-traceability-matrix-package-audit-contract.json: audit contract for research core traceability matrix package generation
- api-router/research-core-traceability-matrix-package-export-contract.json: export contract for research core traceability matrix package generation
- api-router/research-core-traceability-matrix-package-decision-policy.json: decision policy for research core traceability matrix package generation
- api-router/research-core-traceability-matrix-package-ci-contract.json: CI contract for research core traceability matrix package generation
- api-router/research-core-traceability-matrix-package-readiness-gate.json: readiness gate for research core traceability matrix package generation
- api-router/research-core-traceability-matrix-package-api-contract.json: API contract for research core traceability matrix package artifacts
- api-router/research-core-audit-report-package-runtime-plan.json: runtime plan for research core audit report package generation
- api-router/research-core-audit-report-package-input-contract.json: input contract for research core audit report package generation
- api-router/research-core-audit-report-package-finding-contract.json: finding contract for research core audit report package generation
- api-router/research-core-audit-report-package-gap-contract.json: evidence gap contract for research core audit report package generation
- api-router/research-core-audit-report-package-reviewer-question-contract.json: reviewer question contract for research core audit report package generation
- api-router/research-core-audit-report-package-export-contract.json: export contract for research core audit report package generation
- api-router/research-core-audit-report-package-decision-policy.json: decision policy for research core audit report package generation
- api-router/research-core-audit-report-package-ci-contract.json: CI contract for research core audit report package generation
- api-router/research-core-audit-report-package-readiness-gate.json: readiness gate for research core audit report package generation
- api-router/research-core-audit-report-package-api-contract.json: API contract for research core audit report package artifacts
- api-router/research-core-final-review-package-runtime-plan.json: runtime plan for research core final review package generation
- api-router/research-core-final-review-package-input-contract.json: input contract for research core final review package generation
- api-router/research-core-final-review-package-review-item-contract.json: review item contract for research core final review package generation
- api-router/research-core-final-review-package-gap-resolution-contract.json: gap resolution contract for research core final review package generation
- api-router/research-core-final-review-package-signoff-contract.json: signoff contract for research core final review package generation
- api-router/research-core-final-review-package-export-contract.json: export contract for research core final review package generation
- api-router/research-core-final-review-package-decision-policy.json: decision policy for research core final review package generation
- api-router/research-core-final-review-package-ci-contract.json: CI contract for research core final review package generation
- api-router/research-core-final-review-package-readiness-gate.json: readiness gate for research core final review package generation
- api-router/research-core-final-review-package-api-contract.json: API contract for research core final review package artifacts
- api-router/research-core-architecture-freeze-package-runtime-plan.json: runtime plan for research core architecture freeze package generation
- api-router/research-core-architecture-freeze-package-input-contract.json: input contract for research core architecture freeze package generation
- api-router/research-core-architecture-freeze-package-decision-contract.json: decision contract for research core architecture freeze package generation
- api-router/research-core-architecture-freeze-package-cleanup-contract.json: cleanup contract for research core architecture freeze package generation
- api-router/research-core-architecture-freeze-package-paper-scope-contract.json: paper scope contract for research core architecture freeze package generation
- api-router/research-core-architecture-freeze-package-empirical-next-steps-contract.json: empirical next steps contract for research core architecture freeze package generation
- api-router/research-core-architecture-freeze-package-export-contract.json: export contract for research core architecture freeze package generation
- api-router/research-core-architecture-freeze-package-decision-policy.json: decision policy for research core architecture freeze package generation
- api-router/research-core-architecture-freeze-package-ci-contract.json: CI contract for research core architecture freeze package generation
- api-router/research-core-architecture-freeze-package-readiness-gate.json: readiness gate for research core architecture freeze package generation
- api-router/research-core-architecture-freeze-package-api-contract.json: API contract for research core architecture freeze package artifacts
- governance/risk-register.json: transformation and metadata risk documentation
- CITATION.cff: citation metadata for scientific reuse
- report/report.html and report/report.pdf: human-readable reports
`;


const listFiles = async (directory: string, base = directory): Promise<string[]> => {
  const entries = await readdir(directory, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await listFiles(absolute, base));
    } else {
      const relative = path.relative(base, absolute).replace(/\\/g, "/");
      if (relative !== "checksums-sha256.txt" && !relative.endsWith(".zip")) {
        files.push(relative);
      }
    }
  }
  return files.sort();
};

export const createChecksumFile = async (baseDir: string) => {
  const files = await listFiles(baseDir);
  const lines: string[] = [];
  for (const relative of files) {
    const buffer = await readFile(path.join(baseDir, relative));
    const hash = createHash("sha256").update(buffer).digest("hex");
    lines.push(`${hash}  ${relative}`);
  }
  return `${lines.join("\n")}\n`;
};

export const writeEvidenceArtifacts = async (baseDir: string, input: EvidenceInput) => {
  await safeJsonWrite(path.join(baseDir, "manifest.json"), createDatasetManifest(input));
  await writeFile(path.join(baseDir, "README.md"), createOutputReadme(input), "utf-8");
  await safeJsonWrite(path.join(baseDir, "metadata", "data-dictionary.json"), createDataDictionary(input.profileAfter));
  await safeJsonWrite(path.join(baseDir, "metadata", "dcat.jsonld"), createDatasetJsonLd(input));
  await writeFile(path.join(baseDir, "validation", "quality.ttl"), createQualityRdf(input), "utf-8");
  await writeFile(path.join(baseDir, "graph", "neo4j-import.cypher"), createNeo4jCypher(input), "utf-8");
  await safeJsonWrite(path.join(baseDir, "graph", "process-quality-graph.json"), createProcessQualityGraph(input));
  await writeFile(path.join(baseDir, "checksums-sha256.txt"), await createChecksumFile(baseDir), "utf-8");
};
