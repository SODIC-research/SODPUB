import test from "node:test";
import assert from "node:assert/strict";
import { createCatalogFederationPlan, createCatalogRecordPreview, createFederationQualityGate, createHarvestingEndpointDescriptor, createPortalFederationChecklist } from "./catalogFederation.js";

const input = {
  jobId: "job-1",
  title: "Dataset",
  description: "Description"
};

test("creates catalog federation plan", () => {
  const plan = createCatalogFederationPlan(input);
  assert.equal(plan.jobId, "job-1");
  assert.ok(plan.federationTargets.some((target) => target.target === "CKAN portal"));
});

test("creates harvesting endpoint descriptor", () => {
  const descriptor = createHarvestingEndpointDescriptor(input);
  assert.ok(descriptor.descriptor.candidateFiles.some((file) => file.path === "metadata/dcat.ttl"));
  assert.ok(descriptor.descriptor.recommendedHttpHeaders.length >= 2);
});

test("creates portal federation checklist", () => {
  const checklist = createPortalFederationChecklist();
  assert.ok(checklist.checklist.some((item) => item.item === "Stable dataset identifier"));
  assert.ok(checklist.checklist.some((item) => item.item === "License metadata" && item.required));
});

test("creates catalog record preview", () => {
  const preview = createCatalogRecordPreview(input);
  assert.equal(preview.record.title, "Dataset");
  assert.ok(preview.record.distributions.some((distribution) => distribution.artifact === "improved/dataset_improved.csv"));
});

test("creates federation quality gate", () => {
  const gate = createFederationQualityGate({
    validationIssuesAfter: 0,
    privacyRisk: "low",
    securityGatePassed: true,
    publicationReady: true,
    connectorSafetyDocumented: true
  });
  assert.equal(gate.readyForFederation, true);
});

test("federation quality gate blocks high privacy risk", () => {
  const gate = createFederationQualityGate({
    validationIssuesAfter: 0,
    privacyRisk: "high",
    securityGatePassed: true,
    publicationReady: true,
    connectorSafetyDocumented: true
  });
  assert.equal(gate.readyForFederation, false);
});
