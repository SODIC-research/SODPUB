export type SourceFileMetric = {
  path: string;
  lines: number;
  characters: number;
};

const layerCatalog = [
  { layer: "core-pipeline", directories: ["packages/core/src"], purpose: "deterministic CSV, metadata, validation, evidence, release, and reproducibility logic" },
  { layer: "api-service", directories: ["services/api/src"], purpose: "HTTP orchestration, uploads, artifact access, connector actions, and operational endpoints" },
  { layer: "worker-service", directories: ["services/worker/src"], purpose: "Zeebe worker contracts, subscriptions, and controlled runtime experiments" },
  { layer: "frontend", directories: ["apps/frontend/src"], purpose: "operator-facing workflow, review, stewardship, and readiness panels" },
  { layer: "docs", directories: ["docs"], purpose: "human-readable architecture and developer guidance" }
];

const riskLevelForLines = (lines: number) => {
  if (lines >= 2000) return "critical";
  if (lines >= 1000) return "high";
  if (lines >= 500) return "medium";
  return "low";
};

export const createArchitectureLayerIndex = () => ({
  schemaVersion: "sodpub-architecture-layer-index-1.62.0",
  generatedAt: new Date().toISOString(),
  layers: layerCatalog,
  rule: "New functionality should be assigned to one primary layer and should expose artifacts through a narrow contract."
});

export const createModuleBoundaryMap = () => ({
  schemaVersion: "sodpub-module-boundary-map-1.62.0",
  generatedAt: new Date().toISOString(),
  boundaries: [
    {
      module: "pipeline",
      owns: ["artifact generation", "deterministic orchestration", "evidence package assembly"],
      shouldNotOwn: ["HTTP request handling", "UI rendering", "external credential handling"]
    },
    {
      module: "api",
      owns: ["HTTP endpoints", "job state changes", "artifact reads", "connector triggers"],
      shouldNotOwn: ["quality rules", "metadata generation internals", "frontend presentation state"]
    },
    {
      module: "frontend",
      owns: ["operator workflow", "status panels", "form interaction", "readiness visualization"],
      shouldNotOwn: ["artifact generation", "connector side effects", "privacy decisions"]
    },
    {
      module: "worker",
      owns: ["task contracts", "Zeebe subscriptions", "runtime equivalence checkpoints"],
      shouldNotOwn: ["scientific reference implementation", "manual approval decisions"]
    },
    {
      module: "connectors",
      owns: ["external system payloads", "dry-run and publish contracts", "side-effect evidence"],
      shouldNotOwn: ["raw credential storage", "general pipeline state"]
    }
  ],
  enforcement: "Refactoring should reduce cross-layer imports and keep pipeline functions callable without API or frontend dependencies."
});

export const createSourceFileSizeReport = (files: SourceFileMetric[]) => {
  const sorted = [...files].sort((a, b) => b.lines - a.lines);
  const largeFiles = sorted.filter((file) => file.lines >= 500);
  return {
    schemaVersion: "sodpub-source-file-size-report-1.62.0",
    generatedAt: new Date().toISOString(),
    scannedFileCount: files.length,
    totalLines: files.reduce((sum, file) => sum + file.lines, 0),
    largeFileCount: largeFiles.length,
    largestFiles: sorted.slice(0, 20).map((file) => ({
      ...file,
      risk: riskLevelForLines(file.lines)
    })),
    largeFiles: largeFiles.map((file) => ({
      ...file,
      risk: riskLevelForLines(file.lines)
    }))
  };
};

export const createRefactoringBacklog = (files: SourceFileMetric[]) => {
  const report = createSourceFileSizeReport(files);
  const fileTasks = report.largeFiles.map((file) => ({
    id: `REF-${String(report.largeFiles.indexOf(file) + 1).padStart(3, "0")}`,
    target: file.path,
    reason: `${file.lines} lines`,
    recommendation: file.path.includes("pipeline")
      ? "Split artifact groups into layer-specific writer modules and keep pipeline as orchestration facade."
      : file.path.includes("services/api")
        ? "Split endpoints into routers by domain and keep index.ts as server bootstrap."
        : "Split file into cohesive domain modules.",
    priority: file.risk === "critical" ? "highest" : file.risk === "high" ? "high" : "medium"
  }));

  return {
    schemaVersion: "sodpub-refactoring-backlog-1.62.0",
    generatedAt: new Date().toISOString(),
    taskCount: fileTasks.length + 5,
    tasks: [
      ...fileTasks,
      { id: "REF-DOMAIN-001", target: "packages/core/src/pipeline.ts", reason: "central orchestration file writes many artifact groups", recommendation: "Introduce artifact writer registry and domain writer modules.", priority: "highest" },
      { id: "REF-API-001", target: "services/api/src/index.ts", reason: "many endpoints are registered in one bootstrap file", recommendation: "Move endpoints into routers for jobs, artifacts, release, ops, and integrations.", priority: "highest" },
      { id: "REF-TYPES-001", target: "packages/core/src/types.ts", reason: "shared types will grow with evidence domains", recommendation: "Split stable public types from internal artifact-specific shapes.", priority: "medium" },
      { id: "REF-TEST-001", target: "packages/core/src/*.test.ts", reason: "unit tests are broad but not grouped by architectural layer", recommendation: "Add layer-level test suites and a small smoke suite for end-to-end critical paths.", priority: "medium" },
      { id: "REF-DOC-001", target: "docs/architecture", reason: "many layers require a navigable architecture map", recommendation: "Generate a human-readable architecture index from artifact contracts.", priority: "medium" }
    ]
  };
};

export const createDeadCodeReviewPlan = () => ({
  schemaVersion: "sodpub-dead-code-review-plan-1.62.0",
  generatedAt: new Date().toISOString(),
  checks: [
    { check: "unused-exports", command: "npx ts-prune", action: "review false positives before deletion" },
    { check: "unused-dependencies", command: "npx depcheck", action: "remove or justify dependency" },
    { check: "unreachable-api-endpoints", command: "compare OpenAPI paths with Express routes", action: "delete, wire, or document endpoint" },
    { check: "orphan-evidence-artifacts", command: "compare manifest artifacts with pipeline writes", action: "add writer, remove manifest entry, or mark deprecated" },
    { check: "duplicate-contracts", command: "search schemaVersion prefixes and artifact purpose", action: "merge overlapping contracts where semantics match" }
  ],
  deletionRule: "Do not delete code only because it appears unused if it is part of a public artifact contract or planned runtime cutover."
});

export const createTestCoverageRoadmap = () => ({
  schemaVersion: "sodpub-test-coverage-roadmap-1.62.0",
  generatedAt: new Date().toISOString(),
  targetLevels: [
    { level: "unit", target: "all pure artifact factories and validators", currentState: "strong" },
    { level: "integration", target: "API routes, package validation, release bundle, connectors in dry-run mode", currentState: "partial" },
    { level: "end-to-end", target: "frontend upload to public release bundle and package validation", currentState: "open" },
    { level: "runtime-equivalence", target: "local pipeline versus Zeebe shadow dispatch", currentState: "planned and partially scaffolded" },
    { level: "security", target: "auth, role checks, artifact path traversal, upload boundaries", currentState: "needs hardening" }
  ],
  nextTests: [
    "API route smoke tests with Supertest or equivalent",
    "frontend workflow test with a completed demo job",
    "artifact download allowlist and path traversal regression test",
    "connector dry-run does not mutate external state",
    "release candidate selection test with blocked privacy gate"
  ]
});

export const createNamingConventionGuide = () => ({
  schemaVersion: "sodpub-naming-convention-guide-1.62.0",
  generatedAt: new Date().toISOString(),
  conventions: [
    { target: "artifact factories", rule: "create<Domain><ArtifactName>", example: "createPublicReleaseReadinessGate" },
    { target: "artifact files", rule: "kebab-case JSON or stable extension", example: "public-release-readiness-gate.json" },
    { target: "schema versions", rule: "sodpub-<artifact-name>-<semver>", example: "sodpub-maintainability-readiness-gate-1.62.0" },
    { target: "API endpoints", rule: "domain noun path under job when artifact-specific", example: "/api/jobs/:jobId/maintainability" },
    { target: "readiness gates", rule: "boolean plus checks and blockingChecks", example: "ready, checks, blockingChecks" }
  ],
  rule: "Names should explain the scientific evidence role, not only the implementation detail."
});

export const createCodeOwnershipMatrix = () => ({
  schemaVersion: "sodpub-code-ownership-matrix-1.62.0",
  generatedAt: new Date().toISOString(),
  ownership: [
    { area: "evidence package", primaryOwnerRole: "research software maintainer", reviewerRole: "principal investigator" },
    { area: "metadata and standards", primaryOwnerRole: "metadata steward", reviewerRole: "standards reviewer" },
    { area: "privacy and redaction", primaryOwnerRole: "privacy reviewer", reviewerRole: "data protection contact" },
    { area: "connectors and deployment", primaryOwnerRole: "platform engineer", reviewerRole: "publisher" },
    { area: "frontend workflow", primaryOwnerRole: "UX maintainer", reviewerRole: "data steward" },
    { area: "Zeebe runtime", primaryOwnerRole: "workflow engineer", reviewerRole: "research software maintainer" }
  ],
  rule: "Every major architectural layer should have an assigned maintainer and reviewer before pilot use."
});

export const createMaintainabilityRiskRegister = (files: SourceFileMetric[]) => {
  const report = createSourceFileSizeReport(files);
  return {
    schemaVersion: "sodpub-maintainability-risk-register-1.62.0",
    generatedAt: new Date().toISOString(),
    risks: [
      {
        id: "MR-001",
        risk: "Central pipeline file becomes too large to review safely.",
        severity: report.largeFiles.some((file) => file.path.includes("pipeline") && file.lines >= 1000) ? "high" : "medium",
        mitigation: "Split artifact writing into domain writer modules and keep deterministic pipeline tests."
      },
      {
        id: "MR-002",
        risk: "API bootstrap accumulates too many route handlers.",
        severity: report.largeFiles.some((file) => file.path.includes("services/api") && file.lines >= 1000) ? "high" : "medium",
        mitigation: "Introduce Express routers per domain and route smoke tests."
      },
      {
        id: "MR-003",
        risk: "Evidence artifact count grows faster than human documentation.",
        severity: "medium",
        mitigation: "Generate a navigable artifact index and keep README sections grouped by layer."
      },
      {
        id: "MR-004",
        risk: "Duplicate readiness gates create inconsistent release decisions.",
        severity: "medium",
        mitigation: "Define gate hierarchy and document which gate blocks which deployment claim."
      },
      {
        id: "MR-005",
        risk: "Zeebe runtime and local reference implementation diverge.",
        severity: "high",
        mitigation: "Keep local/Zeebe parity gate and runtime equivalence checks mandatory."
      }
    ]
  };
};

export const createMaintainabilityReadinessGate = (files: SourceFileMetric[]) => {
  const report = createSourceFileSizeReport(files);
  const checks = [
    { check: "module-boundary-map-present", passed: true, observed: "maintainability/module-boundary-map.json" },
    { check: "refactoring-backlog-present", passed: true, observed: "maintainability/refactoring-backlog.json" },
    { check: "dead-code-review-plan-present", passed: true, observed: "maintainability/dead-code-review-plan.json" },
    { check: "source-file-size-report-present", passed: true, observed: "maintainability/source-file-size-report.json" },
    { check: "largest-files-under-2000-lines", passed: report.largestFiles.every((file) => file.lines < 2000), observed: report.largestFiles.slice(0, 5).map((file) => ({ path: file.path, lines: file.lines })) },
    { check: "ownership-matrix-present", passed: true, observed: "maintainability/code-ownership-matrix.json" },
    { check: "test-roadmap-present", passed: true, observed: "maintainability/test-coverage-roadmap.json" }
  ];

  return {
    schemaVersion: "sodpub-maintainability-readiness-gate-1.62.0",
    generatedAt: new Date().toISOString(),
    readyForPilotMaintenance: checks.every((check) => check.passed),
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "maintainability-ready-for-pilot" : "maintainability-refactoring-required"
  };
};

export const createMaintainabilityApiContract = () => ({
  schemaVersion: "sodpub-maintainability-api-contract-1.62.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/maintainability",
      purpose: "Read module boundary map, source file size report, refactoring backlog, dead-code plan, test roadmap, naming guide, ownership matrix, risk register, readiness gate, and API contract."
    }
  ]
});
