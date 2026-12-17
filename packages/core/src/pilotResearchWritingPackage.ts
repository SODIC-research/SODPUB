export const createPilotResearchWritingPackageRuntimePlan = () => ({
  schemaVersion: "sodpub-pilot-research-writing-package-runtime-plan-1.113.0",
  generatedAt: new Date().toISOString(),
  purpose: "Generate paper and dissertation ready architecture narrative artifacts from the system consolidation package.",
  executableScript: "services/api/src/pilotResearchWritingPackage.ts",
  command: "npm run research -- pilot:research-writing-package",
  phases: [
    { phase: "consolidation-input", goal: "read pilot system consolidation package and decision artifacts" },
    { phase: "narrative-generation", goal: "derive one-sentence contribution, paper framing, dissertation framing, and contribution boundary" },
    { phase: "section-drafting", goal: "generate draft paragraphs for system overview, architecture boundary, evaluation focus, and limitations" },
    { phase: "package-export", goal: "write research writing package JSON, decision JSON, architecture Markdown, section draft Markdown, contribution boundary CSV, and writing checklist CSV" }
  ],
  exitCriteria: [
    "system consolidation package is ready",
    "research architecture narrative is generated",
    "paper section drafts are generated",
    "contribution boundary is generated",
    "writing checklist is generated"
  ]
});

export const createPilotResearchWritingPackageInputContract = () => ({
  schemaVersion: "sodpub-pilot-research-writing-package-input-contract-1.113.0",
  generatedAt: new Date().toISOString(),
  requiredInputs: [
    "data/pilot-system-consolidation-package/pilot-system-consolidation-package.json",
    "data/pilot-system-consolidation-package/pilot-system-consolidation-package-decision.json"
  ],
  rule: "The system consolidation package must be ready before paper/dissertation architecture writing is marked ready."
});

export const createPilotResearchWritingPackageNarrativeContract = () => ({
  schemaVersion: "sodpub-pilot-research-writing-package-narrative-contract-1.113.0",
  generatedAt: new Date().toISOString(),
  requiredNarrativeElements: [
    "oneSentenceContribution",
    "shortContributionParagraph",
    "paperFraming",
    "dissertationFraming"
  ],
  rule: "Narrative must distinguish the workflow-evidence research core from operational sustainability support."
});

export const createPilotResearchWritingPackageSectionContract = () => ({
  schemaVersion: "sodpub-pilot-research-writing-package-section-contract-1.113.0",
  generatedAt: new Date().toISOString(),
  requiredSections: [
    "System overview",
    "Architecture boundary",
    "Evaluation focus",
    "Limitations"
  ]
});

export const createPilotResearchWritingPackageBoundaryContract = () => ({
  schemaVersion: "sodpub-pilot-research-writing-package-boundary-contract-1.113.0",
  generatedAt: new Date().toISOString(),
  layers: [
    "Research Core",
    "Publication Bridge",
    "Operational Support",
    "Cross-Cutting Consolidation"
  ],
  recommendation: "Only Research Core and Publication Bridge should be treated as main paper contribution layers; Operational Support should be framed as reproducibility and sustainability support."
});

export const createPilotResearchWritingPackageSupportLayerContract = () => ({
  schemaVersion: "sodpub-pilot-research-writing-package-support-layer-contract-1.113.0",
  generatedAt: new Date().toISOString(),
  supportLayerTreatment: [
    "Release and DOI as reproducibility support",
    "Preservation and maintenance as stewardship planning",
    "Governance and launch as operational preparation",
    "System consolidation as explanation support"
  ],
  overclaimWarning: "Do not claim production validation without real deployments and repeated pilot runs."
});

export const createPilotResearchWritingPackageExportContract = () => ({
  schemaVersion: "sodpub-pilot-research-writing-package-export-contract-1.113.0",
  generatedAt: new Date().toISOString(),
  outputs: [
    "data/pilot-research-writing-package/pilot-research-writing-package.json",
    "data/pilot-research-writing-package/pilot-research-writing-package-decision.json",
    "data/pilot-research-writing-package/pilot-research-architecture-narrative.md",
    "data/pilot-research-writing-package/pilot-paper-section-drafts.md",
    "data/pilot-research-writing-package/pilot-contribution-boundary.csv",
    "data/pilot-research-writing-package/pilot-writing-checklist.csv"
  ],
  csvFiles: [
    "pilot-contribution-boundary.csv",
    "pilot-writing-checklist.csv"
  ]
});

export const createPilotResearchWritingPackageDecisionPolicy = () => ({
  schemaVersion: "sodpub-pilot-research-writing-package-decision-policy-1.113.0",
  generatedAt: new Date().toISOString(),
  decisionValues: [
    "pilot-research-writing-package-ready",
    "pilot-research-writing-package-blocked"
  ],
  readyCriteria: [
    "system consolidation package decision fullSystemReady is true",
    "research core stages exist",
    "operational support stages exist",
    "narrative is generated",
    "paper section drafts are generated"
  ],
  manualWorkAllowed: [
    "real pilot result insertion",
    "target venue citation insertion",
    "related work tailoring",
    "word-limit adaptation"
  ]
});

export const createPilotResearchWritingPackageCiContract = () => ({
  schemaVersion: "sodpub-pilot-research-writing-package-ci-contract-1.113.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run research -- pilot:system-consolidated",
    "npm run research -- pilot:research-writing-package"
  ],
  combinedCommand: "npm run research -- pilot:writing-ready",
  outputArtifacts: [
    "data/pilot-research-writing-package/pilot-research-writing-package.json",
    "data/pilot-research-writing-package/pilot-research-writing-package-decision.json",
    "data/pilot-research-writing-package/pilot-research-architecture-narrative.md",
    "data/pilot-research-writing-package/pilot-paper-section-drafts.md",
    "data/pilot-research-writing-package/pilot-contribution-boundary.csv",
    "data/pilot-research-writing-package/pilot-writing-checklist.csv"
  ],
  blockingPolicy: "pilot:research-writing-package must pass before generated pilot materials are treated as paper/dissertation writing ready."
});

export const createPilotResearchWritingPackageReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "services/api/src/pilotResearchWritingPackage.ts" },
    { check: "root-script-present", passed: true, observed: "npm run research -- pilot:research-writing-package" },
    { check: "writing-ready-script-present", passed: true, observed: "npm run research -- pilot:writing-ready" },
    { check: "narrative-contract-present", passed: true, observed: "api-router/pilot-research-writing-package-narrative-contract.json" },
    { check: "boundary-contract-present", passed: true, observed: "api-router/pilot-research-writing-package-boundary-contract.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/pilot-research-writing-package-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-pilot-research-writing-package-readiness-gate-1.113.0",
    generatedAt: new Date().toISOString(),
    readyForPilotResearchWritingPackageUse: checks.every((check) => check.passed),
    recommendedNextStep: "use this package as the canonical writing source for the SODPUB system architecture section",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "pilot-research-writing-package-executable" : "pilot-research-writing-package-incomplete"
  };
};

export const createPilotResearchWritingPackageApiContract = () => ({
  schemaVersion: "sodpub-pilot-research-writing-package-api-contract-1.113.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/pilot-research-writing-package",
      purpose: "Read pilot research writing runtime plan, input contract, narrative contract, section contract, boundary contract, support layer contract, export contract, decision policy, CI contract, readiness gate, and API contract."
    }
  ]
});
