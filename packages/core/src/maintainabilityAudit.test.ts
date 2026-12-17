import test from "node:test";
import assert from "node:assert/strict";
import { createArchitectureLayerIndex, createCodeOwnershipMatrix, createDeadCodeReviewPlan, createMaintainabilityApiContract, createMaintainabilityReadinessGate, createMaintainabilityRiskRegister, createModuleBoundaryMap, createNamingConventionGuide, createRefactoringBacklog, createSourceFileSizeReport, createTestCoverageRoadmap } from "./maintainabilityAudit.js";

const files = [
  { path: "packages/core/src/pipeline.ts", lines: 2500, characters: 100000 },
  { path: "services/api/src/index.ts", lines: 2100, characters: 90000 },
  { path: "apps/frontend/src/main.tsx", lines: 800, characters: 30000 },
  { path: "packages/core/src/types.ts", lines: 200, characters: 8000 }
];

test("creates architecture layer index and module boundary map", () => {
  const index = createArchitectureLayerIndex();
  const boundaries = createModuleBoundaryMap();
  assert.ok(index.layers.some((layer) => layer.layer === "frontend"));
  assert.ok(boundaries.boundaries.some((boundary) => boundary.module === "pipeline"));
});

test("creates source file size report", () => {
  const report = createSourceFileSizeReport(files);
  assert.equal(report.scannedFileCount, 4);
  assert.equal(report.largeFileCount, 3);
  assert.equal(report.largestFiles[0].risk, "critical");
});

test("creates refactoring backlog", () => {
  const backlog = createRefactoringBacklog(files);
  assert.ok(backlog.tasks.some((task) => task.id === "REF-DOMAIN-001"));
  assert.ok(backlog.tasks.some((task) => task.priority === "highest"));
});

test("creates dead code review plan and test coverage roadmap", () => {
  const deadCode = createDeadCodeReviewPlan();
  const tests = createTestCoverageRoadmap();
  assert.ok(deadCode.checks.some((check) => check.check === "unused-exports"));
  assert.ok(tests.targetLevels.some((level) => level.level === "end-to-end"));
});

test("creates naming guide and ownership matrix", () => {
  const naming = createNamingConventionGuide();
  const ownership = createCodeOwnershipMatrix();
  assert.ok(naming.conventions.some((item) => item.target === "artifact factories"));
  assert.ok(ownership.ownership.some((item) => item.area === "Zeebe runtime"));
});

test("creates maintainability risk register and readiness gate", () => {
  const risks = createMaintainabilityRiskRegister(files);
  const gate = createMaintainabilityReadinessGate(files);
  assert.ok(risks.risks.some((risk) => risk.id === "MR-001"));
  assert.equal(gate.readyForPilotMaintenance, false);
  assert.ok(gate.blockingChecks.includes("largest-files-under-2000-lines"));
});

test("creates maintainability API contract", () => {
  const contract = createMaintainabilityApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("maintainability")));
});
