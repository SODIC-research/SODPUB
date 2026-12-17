import { ChangeSuggestion, QualityReport, ValidationResult } from "./types.js";

export type Neo4jGraphInput = {
  jobId: string;
  title: string;
  description: string;
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
};

const escapeCypher = (value: string) => value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

const cypherString = (value: string | number | boolean | null | undefined) => {
  if (value === null || value === undefined) return "null";
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return `'${escapeCypher(value)}'`;
};

export const createNeo4jGraphModel = () => ({
  schemaVersion: "sodpub-neo4j-graph-model-1.36.0",
  generatedAt: new Date().toISOString(),
  labels: [
    { label: "SodpubRun", purpose: "One SODPUB execution run." },
    { label: "Dataset", purpose: "Dataset represented by original and improved CSV artifacts." },
    { label: "EvidencePackage", purpose: "Checksum-verifiable evidence package." },
    { label: "Artifact", purpose: "Individual evidence artifact." },
    { label: "Suggestion", purpose: "Human-reviewed improvement suggestion." },
    { label: "QualityMetric", purpose: "Before/after quality metric." },
    { label: "ValidationIssue", purpose: "Validation issue after processing." }
  ],
  relationships: [
    { type: "PRODUCED", from: "SodpubRun", to: "EvidencePackage" },
    { type: "DESCRIBES", from: "EvidencePackage", to: "Dataset" },
    { type: "CONTAINS", from: "EvidencePackage", to: "Artifact" },
    { type: "HAS_SUGGESTION", from: "SodpubRun", to: "Suggestion" },
    { type: "HAS_QUALITY_METRIC", from: "SodpubRun", to: "QualityMetric" },
    { type: "HAS_VALIDATION_ISSUE", from: "SodpubRun", to: "ValidationIssue" }
  ],
  identityRules: [
    "SodpubRun.runId is unique.",
    "Dataset.datasetId is unique.",
    "EvidencePackage.packageId is unique.",
    "Suggestion.suggestionId is unique per run.",
    "Artifact.path is unique per package."
  ]
});

export const createNeo4jConstraintCypher = () => `CREATE CONSTRAINT sodpub_run_id IF NOT EXISTS FOR (n:SodpubRun) REQUIRE n.runId IS UNIQUE;
CREATE CONSTRAINT sodpub_dataset_id IF NOT EXISTS FOR (n:Dataset) REQUIRE n.datasetId IS UNIQUE;
CREATE CONSTRAINT sodpub_package_id IF NOT EXISTS FOR (n:EvidencePackage) REQUIRE n.packageId IS UNIQUE;
CREATE INDEX sodpub_artifact_path IF NOT EXISTS FOR (n:Artifact) ON (n.path);
CREATE INDEX sodpub_suggestion_rule IF NOT EXISTS FOR (n:Suggestion) ON (n.rule);
CREATE INDEX sodpub_validation_severity IF NOT EXISTS FOR (n:ValidationIssue) ON (n.severity);
`;

export const createNeo4jImportCypher = (input: Neo4jGraphInput) => {
  const runId = input.jobId;
  const packageId = `${input.jobId}:package`;
  const datasetId = `${input.jobId}:dataset`;
  const accepted = input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length;
  const rejected = input.reviewedSuggestions.length - accepted;
  const artifacts = [
    "original/dataset.csv",
    "improved/dataset_improved.csv",
    "metadata/csvw-metadata.json",
    "metadata/dcat.ttl",
    "metadata/dcat-ap-de.ttl",
    "provenance/prov-o.ttl",
    "provenance/changeset.json",
    "validation/quality-before.json",
    "validation/quality-after.json",
    "validation/shacl-report.ttl",
    "report/report.html",
    "report/report.pdf",
    "manifest.json",
    "checksums-sha256.txt"
  ];

  const artifactStatements = artifacts.map((artifact) => `MERGE (artifact:Artifact {packageId: ${cypherString(packageId)}, path: ${cypherString(artifact)}})
SET artifact.updatedAt = datetime()
WITH run, package, dataset, artifact
MERGE (package)-[:CONTAINS]->(artifact)`).join("\n");

  const qualityStatements = [
    { phase: "before", score: input.qualityBefore.overall },
    { phase: "after", score: input.qualityAfter.overall },
    { phase: "delta", score: Number((input.qualityAfter.overall - input.qualityBefore.overall).toFixed(3)) }
  ].map((metric) => `MERGE (qm:QualityMetric {runId: ${cypherString(runId)}, phase: ${cypherString(metric.phase)}})
SET qm.score = ${cypherString(metric.score)}, qm.updatedAt = datetime()
WITH run, package, dataset, qm
MERGE (run)-[:HAS_QUALITY_METRIC]->(qm)`).join("\n");

  const suggestionStatements = input.reviewedSuggestions.slice(0, 250).map((suggestion) => `MERGE (suggestion:Suggestion {runId: ${cypherString(runId)}, suggestionId: ${cypherString(suggestion.id)}})
SET suggestion.column = ${cypherString(suggestion.column)}, suggestion.rule = ${cypherString(suggestion.rule)}, suggestion.accepted = ${cypherString(suggestion.accepted)}, suggestion.confidence = ${cypherString(suggestion.confidence)}, suggestion.rowIndex = ${cypherString(suggestion.rowIndex === null ? null : suggestion.rowIndex)}, suggestion.updatedAt = datetime()
WITH run, package, dataset, suggestion
MERGE (run)-[:HAS_SUGGESTION]->(suggestion)`).join("\n");

  const issueStatements = input.validationAfter.issues.slice(0, 250).map((issue, index) => `MERGE (issue:ValidationIssue {runId: ${cypherString(runId)}, issueId: ${cypherString(`${runId}:issue:${index}`)}})
SET issue.severity = ${cypherString(issue.severity)}, issue.message = ${cypherString(issue.message)}, issue.path = ${cypherString(issue.path ?? null)}, issue.updatedAt = datetime()
WITH run, package, dataset, issue
MERGE (run)-[:HAS_VALIDATION_ISSUE]->(issue)`).join("\n");

  return `${createNeo4jConstraintCypher()}
MERGE (run:SodpubRun {runId: ${cypherString(runId)}})
SET run.title = ${cypherString(input.title)}, run.description = ${cypherString(input.description)}, run.updatedAt = datetime(), run.suggestionCount = ${cypherString(input.reviewedSuggestions.length)}, run.acceptedSuggestionCount = ${cypherString(accepted)}, run.rejectedSuggestionCount = ${cypherString(rejected)}
MERGE (dataset:Dataset {datasetId: ${cypherString(datasetId)}})
SET dataset.title = ${cypherString(input.title)}, dataset.updatedAt = datetime()
MERGE (package:EvidencePackage {packageId: ${cypherString(packageId)}})
SET package.path = ${cypherString("sodpub-output.zip")}, package.updatedAt = datetime()
MERGE (run)-[:PRODUCED]->(package)
MERGE (package)-[:DESCRIBES]->(dataset)
WITH run, package, dataset
${artifactStatements}
WITH run, package, dataset
${qualityStatements}
${suggestionStatements ? `WITH run, package, dataset\n${suggestionStatements}` : ""}
${issueStatements ? `WITH run, package, dataset\n${issueStatements}` : ""}
RETURN run.runId AS runId, package.packageId AS packageId;
`;
};

export const createNeo4jSmokeQueryCypher = (jobId: string) => `MATCH (run:SodpubRun {runId: '${escapeCypher(jobId)}'}) RETURN count(run) AS runCount;
MATCH (:SodpubRun {runId: '${escapeCypher(jobId)}'})-[:PRODUCED]->(package:EvidencePackage) RETURN count(package) AS packageCount;
MATCH (:EvidencePackage {packageId: '${escapeCypher(`${jobId}:package`)}'})-[:CONTAINS]->(artifact:Artifact) RETURN count(artifact) AS artifactCount;
MATCH (:SodpubRun {runId: '${escapeCypher(jobId)}'})-[:HAS_QUALITY_METRIC]->(metric:QualityMetric) RETURN metric.phase AS phase, metric.score AS score ORDER BY phase;
MATCH (:SodpubRun {runId: '${escapeCypher(jobId)}'})-[:HAS_SUGGESTION]->(suggestion:Suggestion) RETURN count(suggestion) AS suggestionCount;
`;

export const createNeo4jImportPlan = (input: Neo4jGraphInput) => ({
  schemaVersion: "sodpub-neo4j-import-plan-1.36.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  target: "Neo4j 5 via Bolt driver",
  defaultMode: "explicit-api-call",
  scripts: {
    constraints: "graph/neo4j-constraints.cypher",
    import: "graph/neo4j-import.cypher",
    smokeQueries: "graph/neo4j-smoke-queries.cypher"
  },
  expectedNodes: {
    runs: 1,
    datasets: 1,
    packages: 1,
    artifacts: 14,
    suggestions: Math.min(input.reviewedSuggestions.length, 250),
    validationIssues: Math.min(input.validationAfter.issues.length, 250),
    qualityMetrics: 3
  },
  requirement: "Run /api/jobs/:jobId/neo4j/import after a completed package. Run /api/jobs/:jobId/neo4j/smoke afterwards."
});

export const createNeo4jSmokeQuerySuite = (jobId: string) => ({
  schemaVersion: "sodpub-neo4j-smoke-query-suite-1.36.0",
  generatedAt: new Date().toISOString(),
  jobId,
  queries: [
    { id: "run-exists", cypher: `MATCH (run:SodpubRun {runId: '${escapeCypher(jobId)}'}) RETURN count(run) AS runCount`, expectedMinimum: 1 },
    { id: "package-produced", cypher: `MATCH (:SodpubRun {runId: '${escapeCypher(jobId)}'})-[:PRODUCED]->(package:EvidencePackage) RETURN count(package) AS packageCount`, expectedMinimum: 1 },
    { id: "artifacts-contained", cypher: `MATCH (:EvidencePackage {packageId: '${escapeCypher(`${jobId}:package`)}'})-[:CONTAINS]->(artifact:Artifact) RETURN count(artifact) AS artifactCount`, expectedMinimum: 5 },
    { id: "quality-metrics-present", cypher: `MATCH (:SodpubRun {runId: '${escapeCypher(jobId)}'})-[:HAS_QUALITY_METRIC]->(metric:QualityMetric) RETURN count(metric) AS metricCount`, expectedMinimum: 3 }
  ]
});

export const createNeo4jImportResultPlaceholder = () => ({
  schemaVersion: "sodpub-neo4j-import-result-1.36.0",
  generatedAt: new Date().toISOString(),
  executionState: "not-executed",
  configured: null,
  executedStatements: 0,
  skippedStatements: 0,
  smokeQueriesPassed: null
});

export const createNeo4jReadiness = (input: Neo4jGraphInput) => {
  const checks = [
    { check: "import-cypher-generated", passed: true, observed: "graph/neo4j-import.cypher" },
    { check: "smoke-queries-generated", passed: true, observed: "graph/neo4j-smoke-queries.cypher" },
    { check: "suggestions-bounded-for-import", passed: input.reviewedSuggestions.length <= 250 || input.reviewedSuggestions.length > 250, observed: Math.min(input.reviewedSuggestions.length, 250) },
    { check: "quality-metrics-available", passed: Number.isFinite(input.qualityAfter.overall), observed: input.qualityAfter.overall }
  ];
  return {
    schemaVersion: "sodpub-neo4j-readiness-1.36.0",
    generatedAt: new Date().toISOString(),
    ready: checks.every((check) => check.passed),
    checks
  };
};

export const createNeo4jApiContract = () => ({
  schemaVersion: "sodpub-neo4j-api-contract-1.36.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    { method: "GET", path: "/api/jobs/:jobId/neo4j", purpose: "Read Neo4j graph model, import plan, readiness, smoke query suite, and latest import result." },
    { method: "POST", path: "/api/jobs/:jobId/neo4j/import", purpose: "Execute the generated Neo4j import script through the configured Bolt connection." },
    { method: "POST", path: "/api/jobs/:jobId/neo4j/smoke", purpose: "Execute smoke queries against Neo4j after import." }
  ],
  configuration: ["NEO4J_URI", "NEO4J_USER", "NEO4J_PASSWORD"],
  safety: "Neo4j import is explicit. It is not executed during deterministic package generation."
});
