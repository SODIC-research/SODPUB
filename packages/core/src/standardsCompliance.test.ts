import test from "node:test";
import assert from "node:assert/strict";
import { createInteroperabilityRiskAssessment, createProfileConformanceRoadmap, createStandardsCitationMap, createStandardsCoverageMatrix, createVocabularyUsageIndex } from "./standardsCompliance.js";

const qualityAfter = {
  technical: 1,
  completeness: 0.9,
  consistency: 0.9,
  metadata: 0.9,
  overall: 0.925,
  metrics: {}
};

const validationAfter = {
  csvwConformant: true,
  shaclConformant: true,
  issues: []
};

test("creates standards coverage matrix", () => {
  const matrix = createStandardsCoverageMatrix({ qualityAfter, validationAfter });
  assert.ok(matrix.overallCoverage > 0.7);
  assert.ok(matrix.standards.some((standard) => standard.shortName === "DCAT"));
});

test("creates profile conformance roadmap", () => {
  const roadmap = createProfileConformanceRoadmap();
  assert.ok(roadmap.roadmap.length >= 3);
  assert.ok(roadmap.roadmap.some((item) => item.target.includes("DCAT-AP.de")));
});

test("creates vocabulary usage index", () => {
  const index = createVocabularyUsageIndex();
  assert.ok(index.vocabularies.some((vocab) => vocab.prefix === "prov"));
  assert.ok(index.vocabularies.some((vocab) => vocab.prefix === "dqv"));
});

test("creates interoperability risk assessment", () => {
  const risk = createInteroperabilityRiskAssessment({ qualityAfter, validationAfter });
  assert.equal(risk.highestSeverity, "low");
  assert.ok(risk.riskCount >= 1);
});

test("creates standards citation map", () => {
  const map = createStandardsCitationMap();
  assert.ok(map.citations.some((citation) => citation.standard === "PROV-O"));
  assert.ok(map.citations.some((citation) => citation.organization === "W3C"));
});
