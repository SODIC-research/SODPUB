import test from "node:test";
import assert from "node:assert/strict";
import { createArchitectureDecisionRecordIndex, createDeveloperDocumentationApiContract, createDeveloperOnboardingGuide, createDissertationIntegrationGuide, createDocumentationReadinessGate, createDocumentationSiteMap, createEvidencePackageGuide, createLocalDemoRunbook, createTroubleshootingKnowledgeBase } from "./developerDocumentation.js";

test("creates developer onboarding guide", () => {
  const guide = createDeveloperOnboardingGuide();
  assert.ok(guide.prerequisites.includes("Node.js 22.x"));
  assert.ok(guide.firstRun.includes("npm run validate:demo"));
});

test("creates local demo runbook", () => {
  const runbook = createLocalDemoRunbook();
  assert.ok(runbook.commands.some((command) => command.command === "npm test"));
  assert.ok(runbook.troubleshooting.some((entry) => entry.symptom.includes("Neo4j")));
});

test("creates evidence package guide", () => {
  const guide = createEvidencePackageGuide();
  assert.ok(guide.sections.some((section) => section.directory === "validation"));
  assert.ok(guide.validationCommand.includes("validatePackage"));
});

test("creates architecture decision record index", () => {
  const index = createArchitectureDecisionRecordIndex();
  assert.ok(index.decisions.some((decision) => decision.id === "ADR-001"));
  assert.ok(index.decisions.every((decision) => decision.status === "accepted"));
});

test("creates dissertation integration guide", () => {
  const guide = createDissertationIntegrationGuide();
  assert.ok(guide.contributionMapping.some((mapping) => mapping.contribution.includes("Reproducible")));
  assert.ok(guide.suggestedChapterUse.some((chapter) => chapter.chapter === "Evaluation"));
});

test("creates troubleshooting knowledge base", () => {
  const kb = createTroubleshootingKnowledgeBase();
  assert.ok(kb.entries.some((entry) => entry.id === "TROUBLE-002"));
});

test("creates documentation site map and readiness gate", () => {
  const siteMap = createDocumentationSiteMap();
  const gate = createDocumentationReadinessGate();
  assert.ok(siteMap.sections.some((section) => section.route === "/api"));
  assert.equal(gate.passed, true);
});

test("creates developer documentation API contract", () => {
  const contract = createDeveloperDocumentationApiContract();
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path === "/api/docs/guides"));
});
