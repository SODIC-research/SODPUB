import test from "node:test";
import assert from "node:assert/strict";
import { createReadinessArtifactRouterArtifactGroupContract, createReadinessArtifactRouterAuthParityRecord, createReadinessArtifactRouterExtractionApiContract, createReadinessArtifactRouterExtractionReadinessGate, createReadinessArtifactRouterResponseShapeContract, createReadinessArtifactRouterRouteMap, createReadinessArtifactRouterRuntimeExtractionRecord, createReadinessArtifactRouterSmokeTestPlan } from "./readinessArtifactRouterExtraction.js";

test("creates readiness artifact router runtime extraction record", () => {
  const record = createReadinessArtifactRouterRuntimeExtractionRecord();
  assert.equal(record.runtimeStatus, "active");
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/frontend-readiness"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/readiness-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/publication-package-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/connector-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/privacy-validation-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/job-lifecycle-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/approval-operator-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/runtime-worker-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/orchestration-overview-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/evaluation-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/preview-artifact-access-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/domain-artifact-summary-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/legacy-artifact-audit-router-extraction"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/api-bootstrap-composition"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/api-integration-harness"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/frontend-smoke-harness"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/connector-smoke-harness"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/configured-connector-harness"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/neo4j-configured-harness"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-readiness-gate"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-deployment-pack"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-rehearsal-pack"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-rehearsal-execution"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-dataset-execution"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-evaluation-metrics"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-observation-analysis"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-participant-feedback"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-synthesis"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-findings-report"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-baseline-comparison"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-study-dossier"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-manuscript-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-conference-submission-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-camera-ready-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-release-archive-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-repository-release-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-doi-deposit-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-preservation-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-maintenance-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-stewardship-review-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-governance-handover-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-operational-launch-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-system-consolidation-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-research-writing-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-study-execution-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-analysis-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-results-computation-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-results-reporting-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-data-publication-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-repository-deposit-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-data-availability-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-manuscript-integration-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-submission-readiness-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-final-submission-archive-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-review-response-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-camera-ready-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-publication-release-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-post-publication-monitoring-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-impact-evidence-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-impact-report-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/pilot-empirical-long-term-stewardship-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/full-system-readiness-report"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/architecture-narrative-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/research-core-extraction-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/research-core-distribution-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/research-core-reviewer-handoff-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/research-core-release-capsule-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/research-core-traceability-matrix-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/research-core-audit-report-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/research-core-final-review-package"));
  assert.ok(record.extractedRoutes.includes("GET /api/jobs/:jobId/research-core-architecture-freeze-package"));
});

test("creates readiness artifact router route map", () => {
  const map = createReadinessArtifactRouterRouteMap();
  assert.ok(map.routeGroups.some((group) => group.route === "supply-chain" && group.artifactCount === 9));
  assert.equal(map.routeGroups.length, 82);
});

test("creates readiness artifact router response shape contract", () => {
  const contract = createReadinessArtifactRouterResponseShapeContract();
  assert.equal(contract.routeCount, 82);
  assert.ok(contract.responseShape.success.includes("named artifacts"));
});

test("creates readiness artifact router auth parity record", () => {
  const record = createReadinessArtifactRouterAuthParityRecord();
  assert.equal(record.parity, true);
  assert.ok(record.routes.every((route) => route.parity === true));
});

test("creates readiness artifact router artifact group contract", () => {
  const contract = createReadinessArtifactRouterArtifactGroupContract();
  assert.ok(contract.groups.some((group) => group.route === "integration-health"));
  assert.ok(contract.rule.includes("must not create"));
});

test("creates readiness artifact router smoke test plan", () => {
  const plan = createReadinessArtifactRouterSmokeTestPlan();
  assert.ok(plan.tests.some((testCase) => testCase.id === "RAR-006"));
});

test("creates readiness artifact router extraction readiness gate", () => {
  const gate = createReadinessArtifactRouterExtractionReadinessGate();
  assert.equal(gate.readyForNextRouterExtraction, true);
  assert.equal(gate.recommendedNextRouter, "stewardship read/write router");
});

test("creates readiness artifact router extraction API contract", () => {
  const contract = createReadinessArtifactRouterExtractionApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("readiness-router-extraction")));
});
