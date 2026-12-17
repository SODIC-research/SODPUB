import test from "node:test";
import assert from "node:assert/strict";
import { createApiRouteSmokeTestPlan, createApiRouterExtractionMap, createDependencyDirectionMatrix, createDomainWriterMigrationChecklist, createPipelineArtifactWriterRegistry, createRefactoringApiContract, createRefactoringDecisionLogTemplate, createRefactoringExecutionPlan, createRefactoringExecutionReadinessGate, createRefactoringRegressionSuitePlan } from "./refactoringExecution.js";

test("creates refactoring execution plan", () => {
  const plan = createRefactoringExecutionPlan();
  assert.ok(plan.phases.some((phase) => phase.phase === "extract-api-routers"));
  assert.ok(plan.nonGoals.some((goal) => goal.includes("output artifact names")));
});

test("creates API router extraction map", () => {
  const map = createApiRouterExtractionMap();
  assert.ok(map.routerModules.some((module) => module.module === "routes/jobs.ts"));
  assert.ok(map.routerModules.some((module) => module.owns.includes("GET /api/docs/openapi.json")));
});

test("creates pipeline artifact writer registry", () => {
  const registry = createPipelineArtifactWriterRegistry();
  assert.ok(registry.writers.some((writer) => writer.id === "privacy-release-writer"));
  assert.equal(registry.interface.name, "ArtifactWriter");
});

test("creates domain writer checklist and dependency direction matrix", () => {
  const checklist = createDomainWriterMigrationChecklist();
  const matrix = createDependencyDirectionMatrix();
  assert.ok(checklist.checklist.every((item) => item.required === true));
  assert.ok(matrix.allowedDirections.some((edge) => edge.from === "packages/core" && edge.to === "services/api" && edge.allowed === false));
});

test("creates regression suite and API smoke test plan", () => {
  const regression = createRefactoringRegressionSuitePlan();
  const smoke = createApiRouteSmokeTestPlan();
  assert.ok(regression.requiredCommands.includes("npm run validate:demo"));
  assert.ok(smoke.routeGroups.some((route) => route.group === "docs"));
});

test("creates decision log template and readiness gate", () => {
  const template = createRefactoringDecisionLogTemplate();
  const gate = createRefactoringExecutionReadinessGate();
  assert.ok(template.fields.includes("rollbackPlan"));
  assert.equal(gate.readyToStartRefactoring, true);
});

test("creates refactoring API contract", () => {
  const contract = createRefactoringApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("refactoring")));
});
