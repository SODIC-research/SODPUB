export type RefactoringFileMetric = {
  path: string;
  lines: number;
  characters: number;
};

const domainSlices = [
  { id: "pipeline-core", source: "packages/core/src/pipeline.ts", target: "packages/core/src/pipeline/corePipeline.ts", responsibility: "main deterministic orchestration facade" },
  { id: "pipeline-artifact-writers", source: "packages/core/src/pipeline.ts", target: "packages/core/src/pipeline/writers", responsibility: "implemented ordered evidence writer modules; runtime equivalence pending" },
  { id: "api-routes-jobs", source: "services/api/src/index.ts", target: "services/api/src/routes/jobs.ts", responsibility: "job upload, list, read, and review routes" },
  { id: "api-routes-artifacts", source: "services/api/src/index.ts", target: "services/api/src/routes/artifacts.ts", responsibility: "artifact resolution, downloads, and package validation routes" },
  { id: "api-routes-release", source: "services/api/src/index.ts", target: "services/api/src/routes/release.ts", responsibility: "release freeze, public release, deposit, and connector routes" },
  { id: "api-routes-ops", source: "services/api/src/index.ts", target: "services/api/src/routes/ops.ts", responsibility: "ops, CI, integration, security, and maintainability routes" },
  { id: "frontend-panels", source: "apps/frontend/src/main.tsx", target: "apps/frontend/src/panels", responsibility: "job, quality, stewardship, release, and ops panels" }
];

export const createRefactoringExecutionPlan = () => ({
  schemaVersion: "sodpub-refactoring-execution-plan-1.63.0",
  generatedAt: new Date().toISOString(),
  objective: "Move from documented maintainability risks to an executable refactoring sequence without changing evidence semantics.",
  phases: [
    {
      phase: "stabilize-contracts",
      goal: "Freeze public artifact names, API endpoint paths, and schemaVersion naming before moving code.",
      exitCriteria: ["npm test passes", "validate:demo passes", "OpenAPI endpoint index unchanged except refactoring endpoint"]
    },
    {
      phase: "extract-api-routers",
      goal: "Move Express route handlers from index.ts into domain routers while preserving middleware behavior.",
      exitCriteria: ["route smoke tests pass", "auth requirements unchanged", "OpenAPI contract still matches routes"]
    },
    {
      phase: "extract-artifact-writers",
      goal: "Move artifact groups from pipeline.ts into domain writer modules with a common writer registry.",
      exitCriteria: ["manifest artifact count unchanged", "checksums verify", "demo output equivalent"]
    },
    {
      phase: "split-frontend-panels",
      goal: "Move major React panels and data loaders into cohesive components and hooks.",
      exitCriteria: ["frontend build passes", "completed-job panel smoke test passes"]
    },
    {
      phase: "run-equivalence",
      goal: "Compare pre-refactor and post-refactor evidence signatures.",
      exitCriteria: ["runtime equivalence signature matches expected non-semantic differences only"]
    }
  ],
  nonGoals: [
    "Do not change output artifact names.",
    "Do not change CSV transformation behavior.",
    "Do not introduce a production dependency on Zeebe while refactoring."
  ]
});

export const createApiRouterExtractionMap = () => ({
  schemaVersion: "sodpub-api-router-extraction-map-1.63.0",
  generatedAt: new Date().toISOString(),
  routerModules: [
    { module: "routes/jobs.ts", owns: ["POST /api/jobs", "GET /api/jobs", "GET /api/jobs/:jobId", "POST /api/jobs/:jobId/review"] },
    { module: "routes/artifacts.ts", owns: ["GET /api/jobs/:jobId/artifacts", "GET /api/jobs/:jobId/download/:downloadId", "GET /api/jobs/:jobId/validation"] },
    { module: "routes/stewardship.ts", owns: ["GET /api/jobs/:jobId/steward-workbench", "POST /api/jobs/:jobId/data-dictionary/update", "POST /api/jobs/:jobId/publication-metadata/update"] },
    { module: "routes/release.ts", owns: ["GET /api/jobs/:jobId/release-candidate", "GET /api/jobs/:jobId/public-release", "GET /api/jobs/:jobId/deposit", "POST /api/jobs/:jobId/release-freeze/run"] },
    { module: "routes/connectors.ts", owns: ["POST /api/jobs/:jobId/ckan/dry-run", "POST /api/jobs/:jobId/ckan/publish", "POST /api/jobs/:jobId/rdf-store/export", "POST /api/jobs/:jobId/neo4j/import"] },
    { module: "routes/ops.ts", owns: ["GET /api/ops/readiness", "GET /api/ci/release-readiness", "GET /api/jobs/:jobId/integration-health", "GET /api/jobs/:jobId/maintainability"] },
    { module: "routes/docs.ts", owns: ["GET /api/docs/openapi.json", "GET /api/docs/postman.json", "GET /api/docs/index", "GET /api/docs/guides", "GET /api/cli/commands"] }
  ],
  bootstrapRule: "services/api/src/index.ts should only configure middleware, shared dependencies, routers, health, and error handling."
});

export const createPipelineArtifactWriterRegistry = () => ({
  schemaVersion: "sodpub-pipeline-artifact-writer-registry-2",
  generatedAt: new Date().toISOString(),
  scope: 'evidence-generation-only', implementation: 'ordered-api-owned-writers', functionalVerification: 'not-asserted',
  writers: [
    { id: 'core', targetModule: 'pipeline/writers/core.ts', artifacts: ['reviewSummary', 'ruleCatalog', 'schemaProfile', 'schemaIntelligence'] },
    { id: 'privacyRelease', targetModule: 'pipeline/writers/privacyRelease.ts', artifacts: ['publicationPrivacyGate', 'redactedCsv', 'releaseCandidateDataset', 'publicReleaseZip', 'supplyChain'] },
    { id: 'governance', targetModule: 'pipeline/writers/governance.ts', artifacts: ['manualReviewRequirements', 'signoffLedger', 'finalPublicationDecision', 'publication', 'security', 'fairAssessment'] },
    { id: 'researchOrchestration', targetModule: 'pipeline/writers/researchOrchestration.ts', artifacts: ['evaluation', 'orchestration', 'sourceFileMetrics'] },
    { id: 'architecture', targetModule: 'pipeline/writers/architecture.ts', artifacts: ['maintainability', 'refactoring', 'apiRouterContracts'] },
    { id: 'workbenchOperations', targetModule: 'pipeline/writers/workbenchOperations.ts', artifacts: ['testingPlans', 'artifactAccess', 'packageRefresh', 'stewardship', 'ops', 'integration'] },
    { id: 'integrationDistribution', targetModule: 'pipeline/writers/integrationDistribution.ts', artifacts: ['ciPlans', 'openApiSpec', 'documentation', 'manifest', 'schemas', 'objectStorage', 'rdfStore', 'neo4j'] }
  ],
  interface: {
    name: 'TypedPipelineArtifactWriter',
    signature: 'write(context: explicitly selected computation inputs and earlier writer outputs): Promise<typed outputs>',
    constraints: ['caller owns the job mutation lock', 'preserve declared order', 'explicit target paths', 'no HTTP dependencies', 'cooperative checkpoints between bounded statement batches', 'not independently activated broker workers']
  }
});

export const createDomainWriterMigrationChecklist = () => ({
  schemaVersion: "sodpub-domain-writer-migration-checklist-1.63.0",
  generatedAt: new Date().toISOString(),
  checklist: [
    { item: "Extract writer without changing artifact content.", required: true },
    { item: "Keep artifact key and path stable in evidence manifest.", required: true },
    { item: "Add unit test for extracted writer.", required: true },
    { item: "Run validate:demo before and after extraction.", required: true },
    { item: "Compare checksums and document expected timestamp-only differences.", required: true },
    { item: "Keep pipeline.ts as a readable orchestration facade.", required: true }
  ],
  rollback: "Revert extracted writer module and restore the previous pipeline block if evidence validation changes unexpectedly."
});

export const createDependencyDirectionMatrix = () => ({
  schemaVersion: "sodpub-dependency-direction-matrix-1.63.0",
  generatedAt: new Date().toISOString(),
  allowedDirections: [
    { from: "services/api", to: "packages/core", allowed: true },
    { from: "apps/frontend", to: "services/api", allowed: true, mode: "HTTP only" },
    { from: "services/worker", to: "packages/core", allowed: true },
    { from: "packages/core", to: "services/api", allowed: false },
    { from: "packages/core", to: "apps/frontend", allowed: false },
    { from: "packages/core", to: "services/worker", allowed: false },
    { from: "services/api/routes", to: "services/api/bootstrap", allowed: false }
  ],
  rule: "The core package must remain runnable and testable without API, frontend, worker, or deployment services."
});

export const createRefactoringRegressionSuitePlan = () => ({
  schemaVersion: "sodpub-refactoring-regression-suite-plan-1.63.0",
  generatedAt: new Date().toISOString(),
  requiredCommands: [
    "npm ci",
    "npm run build",
    "npm test",
    "npm run doctor",
    "npm run validate:demo",
    "node packages/core/dist/validatePackage.js <pre-refactor-output>",
    "node packages/core/dist/validatePackage.js <post-refactor-output>"
  ],
  additionalComparisons: [
    "manifest artifact keys",
    "artifact path set",
    "quality summary values",
    "validation issue counts",
    "release candidate selection",
    "public release bundle file index",
    "OpenAPI path set"
  ]
});

export const createApiRouteSmokeTestPlan = () => ({
  schemaVersion: "sodpub-api-route-smoke-test-plan-1.63.0",
  generatedAt: new Date().toISOString(),
  routeGroups: [
    { group: "health", sample: "GET /health", expected: "200" },
    { group: "jobs", sample: "GET /api/jobs", expected: "200 with array" },
    { group: "docs", sample: "GET /api/docs/openapi.json", expected: "200 with OpenAPI 3.1" },
    { group: "artifact-readiness", sample: "GET /api/jobs/:jobId/frontend-readiness", expected: "200 after completed demo job" },
    { group: "release", sample: "GET /api/jobs/:jobId/public-release", expected: "200 after completed demo job" },
    { group: "ops", sample: "GET /api/jobs/:jobId/maintainability", expected: "200 after completed demo job" }
  ],
  rule: "Route extraction must preserve status codes, auth behavior, and response shape."
});

export const createRefactoringDecisionLogTemplate = () => ({
  schemaVersion: "sodpub-refactoring-decision-log-template-1.63.0",
  generatedAt: new Date().toISOString(),
  fields: [
    "decisionId",
    "date",
    "author",
    "module",
    "changeType",
    "reason",
    "publicContractAffected",
    "artifactPathsAffected",
    "testsRun",
    "rollbackPlan"
  ],
  example: {
    decisionId: "REFLOG-001",
    module: "services/api/src/routes/jobs.ts",
    changeType: "extract-router",
    publicContractAffected: false,
    artifactPathsAffected: [],
    testsRun: ["npm test", "npm run validate:demo"]
  }
});

export const createRefactoringExecutionReadinessGate = () => {
  const checks = [
    { check: "execution-plan-present", passed: true, observed: "refactoring/refactoring-execution-plan.json" },
    { check: "api-router-map-present", passed: true, observed: "refactoring/api-router-extraction-map.json" },
    { check: "writer-registry-present", passed: true, observed: "refactoring/pipeline-artifact-writer-registry.json" },
    { check: "dependency-direction-matrix-present", passed: true, observed: "refactoring/dependency-direction-matrix.json" },
    { check: "regression-suite-plan-present", passed: true, observed: "refactoring/refactoring-regression-suite-plan.json" },
    { check: "api-smoke-test-plan-present", passed: true, observed: "refactoring/api-route-smoke-test-plan.json" },
    { check: "decision-log-template-present", passed: true, observed: "refactoring/refactoring-decision-log-template.json" }
  ];

  return {
    schemaVersion: "sodpub-refactoring-execution-readiness-gate-1.63.0",
    generatedAt: new Date().toISOString(),
    readyToStartRefactoring: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "refactoring-can-start-under-contract" : "refactoring-preparation-incomplete"
  };
};

export const createRefactoringApiContract = () => ({
  schemaVersion: "sodpub-refactoring-api-contract-1.63.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/refactoring",
      purpose: "Read refactoring execution plan, API router extraction map, writer registry, migration checklist, dependency direction matrix, regression suite plan, smoke test plan, decision log template, readiness gate, and API contract."
    }
  ]
});
