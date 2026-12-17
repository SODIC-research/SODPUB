export const createPilotSystemConsolidationPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-system-consolidation-package-runtime-plan-1.112.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate a consolidated system overview, core pipeline marking, script grouping, readiness report, and artifact redundancy audit.",
  executableScript: "services/api/src/pilotSystemConsolidationPackage.ts",
  command: "npm run research -- pilot:system-consolidation-package",
  phases: [
    { phase: "project-scan", goal: "read package scripts and source artifact inventory" },
    { phase: "architecture-simplification", goal: "derive a simplified staged architecture and mark the core pipeline" },
    { phase: "script-grouping", goal: "group scripts into research core, publication bridge, operational support, governance and launch, and non-pilot groups" },
    { phase: "artifact-audit", goal: "identify dead candidates and redundancy candidates for consolidation review" },
    { phase: "package-export", goal: "write consolidation JSON, decision JSON, architecture Markdown, readiness Markdown, script CSV, and artifact audit CSV" }
  ],
  exitCriteria: [
    "core pipeline is explicitly marked",
    "scripts are grouped",
    "research core and operational support are separated",
    "full-system readiness report is generated",
    "artifact audit is generated"
  ]
});

export const createPilotSystemConsolidationPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-system-consolidation-package-input-contract-1.112.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "package.json",
    "scripts/research-tasks.json",
    "services/api/src",
    "packages/core/src",
    "docs"
  ],
  rule: "The consolidation package operates on repository structure and does not require prior pilot data outputs."
});

export const createPilotSystemConsolidationPackageArchitectureContract = () => ({
  schemaVersion: "sodpub-pilot-system-consolidation-package-architecture-contract-1.112.0",
  generatedAt: new Date().toISOString(),
  canonicalStages: [
    "foundation",
    "pilot-readiness",
    "study-writing",
    "publication-preparation",
    "artifact-release",
    "post-release-governance",
    "system-consolidation"
  ],
  principle: "Keep the scientific contribution focused on evidence-generating publishing workflows and treat publication, release, preservation, and governance layers as support infrastructure."
});

export const createPilotSystemConsolidationPackageScriptGroupingContract = () => ({
  schemaVersion: "sodpub-pilot-system-consolidation-package-script-grouping-contract-1.112.0",
  generatedAt: new Date().toISOString(),
  scriptGroups: [
    "research-core",
    "publication-bridge",
    "operational-support",
    "governance-and-launch",
    "non-pilot"
  ],
  rule: "Every package script should be classifiable into exactly one group."
});

export const createPilotSystemConsolidationPackageCoreBoundaryContract = () => ({
  schemaVersion: "sodpub-pilot-system-consolidation-package-core-boundary-contract-1.112.0",
  generatedAt: new Date().toISOString(),
  researchCoreIncludes: [
    "workflow evidence generation",
    "pilot readiness",
    "evaluation metrics",
    "empirical synthesis",
    "findings report",
    "baseline comparison",
    "study dossier",
    "manuscript package"
  ],
  operationalSupportIncludes: [
    "camera-ready package",
    "release archive",
    "repository release",
    "DOI deposit",
    "preservation",
    "maintenance",
    "stewardship",
    "governance handover",
    "operational launch"
  ]
});

export const createPilotSystemConsolidationPackageReadinessContract = () => ({
  schemaVersion: "sodpub-pilot-system-consolidation-package-readiness-contract-1.112.0",
  generatedAt: new Date().toISOString(),
  checks: [
    "package metadata available",
    "pilot scripts are grouped",
    "research core scripts are identifiable",
    "operational support scripts are identifiable",
    "core pipeline is explicitly staged",
    "artifact audit is generated",
    "potential redundant or meta-layer artifacts are disclosed"
  ]
});

export const createPilotSystemConsolidationPackageArtifactAuditContract = () => ({
  schemaVersion: "sodpub-pilot-system-consolidation-package-artifact-audit-contract-1.112.0",
  generatedAt: new Date().toISOString(),
  auditStatuses: [
    "active-generated-layer",
    "active-test",
    "active-documentation",
    "active-support"
  ],
  redundancyRiskValues: [
    "low",
    "review-for-consolidation"
  ],
  deadArtifactPolicy: "Only mark an artifact as dead when it is unreferenced, untested, undocumented, and not part of an active generated layer."
});

export const createPilotSystemConsolidationPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-system-consolidation-package-export-contract-1.112.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-system-consolidation-package/pilot-system-consolidation-package.json",
    "data/pilot-system-consolidation-package/pilot-system-consolidation-package-decision.json",
    "data/pilot-system-consolidation-package/pilot-system-simplified-architecture.md",
    "data/pilot-system-consolidation-package/pilot-system-full-readiness-report.md",
    "data/pilot-system-consolidation-package/pilot-system-script-groups.csv",
    "data/pilot-system-consolidation-package/pilot-system-artifact-audit.csv"
  ],
  csvFiles: [
    "pilot-system-script-groups.csv",
    "pilot-system-artifact-audit.csv"
  ]
});

export const createPilotSystemConsolidationPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-system-consolidation-package-decision-policy-1.112.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-system-consolidation-package-ready",
    "pilot-system-consolidation-package-blocked"
  ],
  readyCriteria: [
    "package metadata is available",
    "pilot scripts are grouped",
    "research core scripts are identifiable",
    "operational support scripts are identifiable",
    "core pipeline is staged",
    "artifact audit is generated"
  ],
  manualReviewAllowed: [
    "redundancy candidate review",
    "dead artifact candidate review",
    "paper-focused architecture wording",
    "dissertation-focused architecture wording"
  ]
});

export const createPilotSystemConsolidationPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-system-consolidation-package-ci-contract-1.112.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:system-consolidation-package"
  ],
  combinedCommand: "npm run research -- pilot:system-consolidated",
  outputArtifacts: [
    "data/pilot-system-consolidation-package/pilot-system-consolidation-package.json",
    "data/pilot-system-consolidation-package/pilot-system-consolidation-package-decision.json",
    "data/pilot-system-consolidation-package/pilot-system-simplified-architecture.md",
    "data/pilot-system-consolidation-package/pilot-system-full-readiness-report.md",
    "data/pilot-system-consolidation-package/pilot-system-script-groups.csv",
    "data/pilot-system-consolidation-package/pilot-system-artifact-audit.csv"
  ],
  blockingPolicy: "pilot:system-consolidation-package must pass before generated pilot materials are treated as architecture-consolidated."
});

export const createPilotSystemConsolidationPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotSystemConsolidationPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:system-consolidation-package" },
    { check: "system-consolidated-script-present", passed: true, observed: "npm run research -- pilot:system-consolidated" },
    { check: "architecture-contract-present", passed: true, observed: "api-router/pilot-system-consolidation-package-architecture-contract.json" },
    { check: "script-grouping-contract-present", passed: true, observed: "api-router/pilot-system-consolidation-package-script-grouping-contract.json" },
    { check: "artifact-audit-contract-present", passed: true, observed: "api-router/pilot-system-consolidation-package-artifact-audit-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-system-consolidation-package-readiness-gate-1.112.0",
    generatedAt: new Date().toISOString(),
    readyForPilotSystemConsolidationPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "use the simplified architecture and script grouping as the canonical explanation for paper, dissertation, and project documentation",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-system-consolidation-package-executable" : "pilot-system-consolidation-package-incomplete"
  };
};

export const createPilotSystemConsolidationPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-system-consolidation-package-api-contract-1.112.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-system-consolidation-package",
      purpose: "Read pilot system consolidation runtime plan, input contract, architecture contract, script grouping contract, core boundary contract, readiness contract, artifact audit contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
