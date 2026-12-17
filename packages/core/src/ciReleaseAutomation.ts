export type CiQualityGateInput = {
  buildPassed?: boolean;
  testsPassed?: boolean;
  validateDemoPassed?: boolean;
  evidenceArtifactCount?: number;
  verifiedChecksums?: number;
  securityReviewPassed?: boolean;
};

export const createGithubCiWorkflowSpec = () => ({
  schemaVersion: "sodpub-github-ci-workflow-spec-1.48.0",
  generatedAt: new Date().toISOString(),
  workflowFile: ".github/workflows/ci.yml",
  triggers: ["push", "pull_request"],
  jobs: [
    {
      id: "build-test-validate",
      runner: "ubuntu-latest",
      nodeVersions: ["22.x"],
      commands: [
        "npm ci",
        "npm run build",
        "npm test",
        "npm run validate:demo"
      ],
      required: true
    }
  ],
  artifactPolicy: "Upload demo evidence package and validation output only when useful for debugging. Do not upload sensitive CSV data from real runs."
});

export const createGithubReleaseWorkflowSpec = () => ({
  schemaVersion: "sodpub-github-release-workflow-spec-1.48.0",
  generatedAt: new Date().toISOString(),
  workflowFile: ".github/workflows/release.yml",
  triggers: ["workflow_dispatch", "tag v*"],
  jobs: [
    {
      id: "release-package",
      runner: "ubuntu-latest",
      commands: [
        "npm ci",
        "npm run build",
        "npm test",
        "npm run validate:demo",
        "zip -r sodpub-source-release.zip . -x '**/node_modules/**' '**/data/**' '**/dist/**'"
      ],
      required: true
    }
  ],
  releaseArtifacts: [
    "sodpub-source-release.zip",
    "demo evidence validation output",
    "CHANGELOG.md",
    "CITATION.cff if present"
  ]
});

export const createBranchProtectionPolicy = () => ({
  schemaVersion: "sodpub-branch-protection-policy-1.48.0",
  generatedAt: new Date().toISOString(),
  recommendedRules: [
    "Require pull request before merging into main.",
    "Require status checks: build-test-validate.",
    "Require branches to be up to date before merging.",
    "Disallow force pushes on main.",
    "Require review for changes touching services/api, packages/core, evidence validation, or release workflows.",
    "Require signed tags for formal releases when repository policy allows it."
  ],
  requiredStatusChecks: ["build-test-validate"],
  protectedBranches: ["main"]
});

export const createDependencyUpdatePolicy = () => ({
  schemaVersion: "sodpub-dependency-update-policy-1.48.0",
  generatedAt: new Date().toISOString(),
  updateCadence: "monthly for routine updates, immediately for critical security advisories",
  packageManagers: ["npm"],
  checksAfterUpdate: [
    "npm ci",
    "npm run build",
    "npm test",
    "npm run validate:demo"
  ],
  riskPolicy: [
    "Major dependency updates require manual review.",
    "Camunda, Neo4j, RDF store, and validator dependencies require integration smoke tests.",
    "No dependency update should change evidence package schemas without a changelog entry and validator test update."
  ]
});

export const createReproducibleBuildAttestationPlan = () => ({
  schemaVersion: "sodpub-reproducible-build-attestation-plan-1.48.0",
  generatedAt: new Date().toISOString(),
  attestationInputs: [
    "git commit SHA",
    "package-lock.json hash",
    "Node.js version",
    "SODPUB version",
    "npm run build output",
    "npm test output",
    "npm run validate:demo output"
  ],
  generatedArtifacts: [
    "ci/build-attestation.json",
    "ci/ci-quality-gate-status.json",
    "ci/release-workflow-spec.json"
  ],
  rule: "A release is reproducible only when the source revision, lockfile, build environment, tests, and demo validation are recorded."
});

export const createContainerBuildMatrix = () => ({
  schemaVersion: "sodpub-container-build-matrix-1.48.0",
  generatedAt: new Date().toISOString(),
  images: [
    { name: "sodpub-api", dockerfile: "services/api/Dockerfile", required: true },
    { name: "sodpub-frontend", dockerfile: "apps/frontend/Dockerfile", required: true },
    { name: "sodpub-worker", dockerfile: "services/worker/Dockerfile", required: false }
  ],
  smokeTests: [
    { image: "sodpub-api", command: "curl http://localhost:8080/health" },
    { image: "sodpub-frontend", command: "curl http://localhost:5173" },
    { image: "sodpub-worker", command: "SODPUB_WORKER_MODE=contract npm run start -w @sodpub/worker" }
  ]
});

export const createCiQualityGateStatus = (input: CiQualityGateInput = {}) => {
  const checks = [
    { check: "build-passed", passed: input.buildPassed === true },
    { check: "tests-passed", passed: input.testsPassed === true },
    { check: "validate-demo-passed", passed: input.validateDemoPassed === true },
    { check: "evidence-artifact-count-present", passed: typeof input.evidenceArtifactCount === "number" && input.evidenceArtifactCount > 0 },
    { check: "verified-checksums-present", passed: typeof input.verifiedChecksums === "number" && input.verifiedChecksums > 0 },
    { check: "security-review-state-explicit", passed: input.securityReviewPassed !== undefined }
  ];

  return {
    schemaVersion: "sodpub-ci-quality-gate-status-1.48.0",
    generatedAt: new Date().toISOString(),
    passed: checks.every((check) => check.passed),
    checks,
    observed: {
      evidenceArtifactCount: input.evidenceArtifactCount ?? null,
      verifiedChecksums: input.verifiedChecksums ?? null
    },
    recommendation: checks.every((check) => check.passed)
      ? "CI quality gate passed."
      : "CI quality gate is not passed. Do not create a formal release."
  };
};

export const createReleaseTaggingPolicy = () => ({
  schemaVersion: "sodpub-release-tagging-policy-1.48.0",
  generatedAt: new Date().toISOString(),
  versioningRule: "Use semantic-style version tags vMAJOR.MINOR.PATCH for public research software releases.",
  requiredBeforeTag: [
    "CHANGELOG.md contains release entry.",
    "package.json workspace versions are aligned.",
    "npm test passes.",
    "npm run validate:demo passes.",
    "Evidence package validator expected artifact count is updated.",
    "Release notes mention known limitations."
  ],
  tagPattern: "v*.*.*"
});

export const createCiReleaseApiContract = () => ({
  schemaVersion: "sodpub-ci-release-api-contract-1.48.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/ci/release-readiness",
      purpose: "Read CI workflow spec, release workflow spec, branch protection policy, dependency policy, build attestation plan, container build matrix, CI quality gate status, tagging policy, and API contract."
    }
  ]
});
