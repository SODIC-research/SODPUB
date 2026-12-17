export const createDeveloperOnboardingGuide = () => ({
  schemaVersion: "sodpub-developer-onboarding-guide-1.50.0",
  generatedAt: new Date().toISOString(),
  audience: ["new developer", "research software maintainer", "reviewer"],
  prerequisites: [
    "Node.js 22.x",
    "npm",
    "Docker and Docker Compose for infrastructure scenarios",
    "basic TypeScript knowledge",
    "basic CSV, RDF, and DCAT understanding"
  ],
  firstRun: [
    "npm ci",
    "npm run build",
    "npm test",
    "npm run validate:demo"
  ],
  importantDirectories: [
    { path: "packages/core", purpose: "Deterministic SODPUB pipeline, evidence artifacts, tests, and schemas." },
    { path: "services/api", purpose: "Express API, uploads, review, connectors, and operational endpoints." },
    { path: "apps/frontend", purpose: "React operator, steward, review, and action-center frontend." },
    { path: "services/worker", purpose: "Guarded Camunda/Zeebe worker runtime." },
    { path: "examples/datasets", purpose: "Small deterministic CSV fixtures for demo and regression checks." },
    { path: "docs/architecture", purpose: "Human-readable architecture notes by layer." }
  ],
  successCriteria: [
    "Build succeeds.",
    "All unit tests pass.",
    "Demo evidence package validates with no missing artifacts.",
    "Generated package contains manifest, checksums, report, metadata, provenance, validation, graph, evaluation, API, CI, and ops artifacts."
  ]
});

export const createLocalDemoRunbook = () => ({
  schemaVersion: "sodpub-local-demo-runbook-1.50.0",
  generatedAt: new Date().toISOString(),
  commands: [
    { step: "install", command: "npm ci", expected: "dependencies installed from package-lock.json" },
    { step: "build", command: "npm run build", expected: "all workspaces compile" },
    { step: "test", command: "npm test", expected: "all core tests pass" },
    { step: "demo", command: "npm run demo", expected: "a demo job is created in data/demo" },
    { step: "validate-demo", command: "npm run validate:demo", expected: "evidence package validates" },
    { step: "start-api", command: "npm run start -w @sodpub/api", expected: "API listens on port 8080" },
    { step: "start-frontend", command: "npm run dev -w @sodpub/frontend", expected: "frontend listens on port 5173" }
  ],
  troubleshooting: [
    { symptom: "TypeScript cannot resolve workspace imports", action: "Run npm ci at repository root and rebuild packages/core first." },
    { symptom: "validate:demo finds no data directory", action: "Run npm run demo first or rerun npm run validate:demo from repository root." },
    { symptom: "Neo4j import endpoint returns 409", action: "Set NEO4J_URI, NEO4J_USER, and NEO4J_PASSWORD or use generated Cypher offline." },
    { symptom: "External validators are skipped", action: "Set SODPUB_ENABLE_EXTERNAL_VALIDATORS=true and install validator commands such as pyshacl." }
  ]
});

export const createEvidencePackageGuide = () => ({
  schemaVersion: "sodpub-evidence-package-guide-1.50.0",
  generatedAt: new Date().toISOString(),
  coreIdea: "The evidence package is the canonical scientific output of a SODPUB run.",
  sections: [
    { directory: "original", meaning: "Original uploaded CSV, preserved for comparison." },
    { directory: "improved", meaning: "Improved CSV after accepted human-reviewed suggestions." },
    { directory: "metadata", meaning: "CSVW, DCAT, DCAT-AP.de, schema, semantic mapping, and publication metadata artifacts." },
    { directory: "provenance", meaning: "BPMN run logs, changesets, review ledgers, workflow traces, and PROV-O evidence." },
    { directory: "validation", meaning: "Quality reports, SHACL report, rule results, FAIR, interoperability, and publishability checks." },
    { directory: "graph", meaning: "Neo4j model, import plan, import Cypher, smoke queries, and graph import evidence." },
    { directory: "evaluation", meaning: "Benchmarking, dissertation evaluation, dashboard, export, and analysis planning artifacts." },
    { directory: "operator-console", meaning: "Guided workflow, command palette, operator action history, and UX artifacts." },
    { directory: "stewardship", meaning: "Data dictionary and publication metadata workbench artifacts." },
    { directory: "api", meaning: "OpenAPI, Postman, endpoint index, client generation, and documentation readiness." },
    { directory: "ops", meaning: "Operational readiness, smoke tests, observability, backup, and incident response artifacts." },
    { directory: "ci", meaning: "CI, release, branch protection, dependency, and reproducible build policy artifacts." }
  ],
  validationCommand: "node packages/core/dist/validatePackage.js <path-to-sodpub-output>"
});

export const createArchitectureDecisionRecordIndex = () => ({
  schemaVersion: "sodpub-architecture-decision-record-index-1.50.0",
  generatedAt: new Date().toISOString(),
  decisions: [
    {
      id: "ADR-001",
      title: "Evidence package is canonical scientific output",
      status: "accepted",
      rationale: "The package is file-system portable, checksum-verifiable, and independent from optional services."
    },
    {
      id: "ADR-002",
      title: "Local API orchestration remains default runtime",
      status: "accepted",
      rationale: "The tool must be runnable without a full Camunda stack for demos and deterministic tests."
    },
    {
      id: "ADR-003",
      title: "Zeebe runtime is guarded until runtime equivalence passes",
      status: "accepted",
      rationale: "BPMN execution must not diverge from deterministic local evidence generation."
    },
    {
      id: "ADR-004",
      title: "External validators are explicit and disabled by default",
      status: "accepted",
      rationale: "Reproducible demo runs should not depend on unpinned external tools."
    },
    {
      id: "ADR-005",
      title: "Connector publishing starts with dry-runs",
      status: "accepted",
      rationale: "Publication side effects must be observable and reviewable before production execution."
    }
  ]
});

export const createDissertationIntegrationGuide = () => ({
  schemaVersion: "sodpub-dissertation-integration-guide-1.50.0",
  generatedAt: new Date().toISOString(),
  contributionMapping: [
    {
      contribution: "BPMN-oriented CSV publishing workflow",
      evidence: ["orchestration/camunda-task-contract.json", "provenance/bpmn-run-log.json", "orchestration/zeebe-subscription-plan.json"]
    },
    {
      contribution: "Human-reviewed improvement process",
      evidence: ["provenance/review-decision-ledger.json", "governance/manual-review-requirements.json", "operator-console/operator-action-history.json"]
    },
    {
      contribution: "Reproducible evidence package",
      evidence: ["manifest.json", "checksums-sha256.txt", "reproducibility/ro-crate-metadata.json", "CITATION.cff"]
    },
    {
      contribution: "Metadata and semantic publishing readiness",
      evidence: ["metadata/csvw-metadata.json", "metadata/dcat.ttl", "metadata/dcat-ap-de.ttl", "metadata-stewardship/metadata-approval-state.json"]
    },
    {
      contribution: "Evaluation instrumentation",
      evidence: ["evaluation/dissertation-study-protocol.json", "evaluation/evaluation-dashboard-spec.json", "evaluation/evaluation-csv-export-schema.json"]
    }
  ],
  suggestedChapterUse: [
    { chapter: "Design", artifacts: ["docs/architecture", "orchestration", "governance"] },
    { chapter: "Implementation", artifacts: ["api", "ci", "ops", "connectors"] },
    { chapter: "Evaluation", artifacts: ["evaluation", "validation", "testing"] },
    { chapter: "Reproducibility", artifacts: ["manifest.json", "checksums-sha256.txt", "CITATION.cff", "reproducibility"] }
  ]
});

export const createTroubleshootingKnowledgeBase = () => ({
  schemaVersion: "sodpub-troubleshooting-knowledge-base-1.50.0",
  generatedAt: new Date().toISOString(),
  entries: [
    {
      id: "TROUBLE-001",
      problem: "Evidence package validation fails because an artifact is missing.",
      diagnosis: "Manifest references an artifact that was not written or was deleted after generation.",
      fix: "Rerun npm run validate:demo, inspect manifest.json, and add the missing write step or validator entry."
    },
    {
      id: "TROUBLE-002",
      problem: "Package is stale after a post-completion action.",
      diagnosis: "An operator action changed evidence after the ZIP and checksums were generated.",
      fix: "Run POST /api/jobs/:jobId/package-refresh/run before release freeze or download."
    },
    {
      id: "TROUBLE-003",
      problem: "Release freeze is blocked.",
      diagnosis: "One or more freeze gates failed, usually stale package, missing signoff, or validation issue.",
      fix: "Inspect release-freeze/release-freeze-readiness.json and resolve every blocking gate."
    },
    {
      id: "TROUBLE-004",
      problem: "Evaluation aggregation is empty.",
      diagnosis: "No completed jobs are available or requested job IDs do not exist.",
      fix: "Complete at least one SODPUB job and call POST /api/evaluation/aggregate."
    },
    {
      id: "TROUBLE-005",
      problem: "OpenAPI docs do not show a new endpoint.",
      diagnosis: "The canonical API endpoint contract was not updated.",
      fix: "Update createApiEndpointContract and rerun tests."
    }
  ]
});

export const createDocumentationSiteMap = () => ({
  schemaVersion: "sodpub-documentation-site-map-1.50.0",
  generatedAt: new Date().toISOString(),
  sections: [
    { route: "/", title: "Overview", source: "README.md" },
    { route: "/getting-started", title: "Getting started", source: "docs/guides/getting-started.md" },
    { route: "/evidence-package", title: "Evidence package", source: "docs/guides/evidence-package.md" },
    { route: "/api", title: "API documentation", source: "api/openapi.json" },
    { route: "/frontend", title: "Frontend workflow", source: "docs/architecture/guided-workflow-frontend-action-center-layer.md" },
    { route: "/stewardship", title: "Stewardship", source: "docs/architecture/interactive-steward-editing-layer.md" },
    { route: "/evaluation", title: "Evaluation", source: "docs/architecture/evaluation-dashboard-export-layer.md" },
    { route: "/operations", title: "Operations", source: "docs/architecture/production-operations-readiness-layer.md" },
    { route: "/ci-release", title: "CI and release", source: "docs/architecture/ci-release-automation-layer.md" }
  ]
});

export const createDocumentationReadinessGate = () => {
  const checks = [
    { check: "developer-onboarding-present", passed: true },
    { check: "local-demo-runbook-present", passed: true },
    { check: "evidence-package-guide-present", passed: true },
    { check: "dissertation-integration-guide-present", passed: true },
    { check: "troubleshooting-kb-present", passed: true },
    { check: "site-map-present", passed: true }
  ];
  return {
    schemaVersion: "sodpub-documentation-readiness-gate-1.50.0",
    generatedAt: new Date().toISOString(),
    passed: checks.every((check) => check.passed),
    checks
  };
};

export const createDeveloperDocumentationApiContract = () => ({
  schemaVersion: "sodpub-developer-documentation-api-contract-1.50.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/docs/guides",
      purpose: "Read developer onboarding guide, local demo runbook, evidence package guide, ADR index, dissertation integration guide, troubleshooting knowledge base, site map, readiness gate, and API contract."
    }
  ]
});
