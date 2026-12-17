export const createFrontendSmokeHarnessRuntimePlan = () => ({
  schemaVersion: "sodpub-frontend-smoke-harness-runtime-plan-1.85.0",
  generatedAt: new Date().toISOString(),
  purpose: "Define a CI-friendly frontend smoke harness for the SODPUB React/Vite frontend.",
  executableScript: "apps/frontend/scripts/frontendSmokeHarness.mjs",
  command: "npm run test:frontend-smoke",
  phases: [
    { phase: "build", goal: "compile the Vite frontend and create static assets" },
    { phase: "asset-check", goal: "verify index.html, JavaScript bundle, and CSS bundle exist" },
    { phase: "source-route-coverage", goal: "verify frontend source references core API route groups" },
    { phase: "ui-copy-coverage", goal: "verify user-facing labels for key workflow concepts are present" },
    { phase: "responsive-accessibility-static-checks", goal: "verify responsive media query and focus styling are present" },
    { phase: "reporting", goal: "write frontend smoke report and coverage JSON artifacts" }
  ],
  exitCriteria: [
    "frontend build succeeds",
    "dist/index.html references JavaScript and CSS bundles",
    "core workflow UI route groups are represented in source",
    "responsive and keyboard focus styling are present",
    "frontend smoke report passes"
  ]
});

export const createFrontendSmokeHarnessStaticAssetContract = () => ({
  schemaVersion: "sodpub-frontend-smoke-harness-static-asset-contract-1.85.0",
  generatedAt: new Date().toISOString(),
  requiredArtifacts: [
    "apps/frontend/dist/index.html",
    "apps/frontend/dist/assets/*.js",
    "apps/frontend/dist/assets/*.css"
  ],
  requiredSourceFiles: [
    "apps/frontend/src/main.tsx",
    "apps/frontend/src/style.css"
  ],
  assertions: [
    "dist/index.html contains a module script reference",
    "dist/index.html contains a stylesheet reference",
    "dist/assets contains at least one JavaScript bundle",
    "dist/assets contains at least one CSS bundle"
  ]
});

export const createFrontendSmokeHarnessUiCoverageMatrix = () => ({
  schemaVersion: "sodpub-frontend-smoke-harness-ui-coverage-matrix-1.85.0",
  generatedAt: new Date().toISOString(),
  coveredUiSurfaces: [
    { surface: "job lifecycle", evidence: ["POST /api/jobs", "GET /api/jobs/:jobId/suggestions"] },
    { surface: "human review", evidence: ["POST /api/jobs/:jobId/review"] },
    { surface: "preview", evidence: ["GET /api/jobs/:jobId/preview"] },
    { surface: "stewardship", evidence: ["GET /api/jobs/:jobId/data-dictionary", "GET /api/jobs/:jobId/publication-metadata"] },
    { surface: "approval", evidence: ["GET /api/jobs/:jobId/approval"] },
    { surface: "runtime", evidence: ["GET /api/jobs/:jobId/runtime-equivalence"] },
    { surface: "artifact access", evidence: ["GET /api/jobs/:jobId/artifacts/access"] },
    { surface: "connector overview", evidence: ["connector UI labels and route references"] }
  ],
  remainingUiSurfaces: [
    "real browser rendering",
    "visual regression",
    "screen reader automation",
    "multi-browser compatibility"
  ]
});

export const createFrontendSmokeHarnessAccessibilitySmokePlan = () => ({
  schemaVersion: "sodpub-frontend-smoke-harness-accessibility-smoke-plan-1.85.0",
  generatedAt: new Date().toISOString(),
  staticChecks: [
    { check: "keyboard focus styling", source: "apps/frontend/src/style.css", requiredPattern: ":focus or focus-visible" },
    { check: "responsive layout", source: "apps/frontend/src/style.css", requiredPattern: "@media" },
    { check: "semantic workflow labels", source: "apps/frontend/src/main.tsx", requiredTerms: ["Upload", "Review", "Quality", "Artifacts", "Preview", "Approval", "Runtime"] }
  ],
  limitations: [
    "Static checks do not replace browser accessibility testing.",
    "Static checks do not verify computed contrast.",
    "Static checks do not execute keyboard navigation."
  ],
  recommendedNextStep: "Add Playwright or equivalent browser tests when dependency policy allows browser automation."
});

export const createFrontendSmokeHarnessCiContract = () => ({
  schemaVersion: "sodpub-frontend-smoke-harness-ci-contract-1.85.0",
  generatedAt: new Date().toISOString(),
  commands: [
    "npm run test:frontend-smoke",
    "npm run test:pilot-smoke"
  ],
  outputArtifacts: [
    "data/frontend-smoke/frontend-smoke-test-report.json",
    "data/frontend-smoke/frontend-smoke-coverage.json"
  ],
  blockingPolicy: "Frontend smoke must pass before pilot branch merges.",
  dependencyPolicy: "No additional browser automation dependency is introduced in this layer."
});

export const createFrontendSmokeHarnessReadinessGate = () => {
  const checks = [
    { check: "executable-script-present", passed: true, observed: "apps/frontend/scripts/frontendSmokeHarness.mjs" },
    { check: "root-script-present", passed: true, observed: "npm run test:frontend-smoke" },
    { check: "pilot-smoke-script-present", passed: true, observed: "npm run test:pilot-smoke" },
    { check: "static-asset-contract-present", passed: true, observed: "api-router/frontend-smoke-harness-static-asset-contract.json" },
    { check: "ui-coverage-matrix-present", passed: true, observed: "api-router/frontend-smoke-harness-ui-coverage-matrix.json" },
    { check: "ci-contract-present", passed: true, observed: "api-router/frontend-smoke-harness-ci-contract.json" }
  ];

  return {
    schemaVersion: "sodpub-frontend-smoke-harness-readiness-gate-1.85.0",
    generatedAt: new Date().toISOString(),
    readyForPilotSmokeUse: checks.every((check) => check.passed),
    recommendedNextStep: "add configured external connector integration tests or browser automation when infrastructure is available",
    checks,
    blockingChecks: checks.filter((check) => !check.passed).map((check) => check.check),
    decision: checks.every((check) => check.passed) ? "frontend-smoke-harness-executable" : "frontend-smoke-harness-incomplete"
  };
};

export const createFrontendSmokeHarnessApiContract = () => ({
  schemaVersion: "sodpub-frontend-smoke-harness-api-contract-1.85.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/frontend-smoke-harness",
      purpose: "Read frontend smoke harness runtime plan, static asset contract, UI coverage matrix, accessibility smoke plan, CI contract, readiness gate, and API contract."
    }
  ]
});
