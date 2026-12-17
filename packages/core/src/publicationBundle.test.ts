import test from "node:test";
import assert from "node:assert/strict";
import { createEvaluationSnapshot, createFrictionlessDataPackage, createPortalConnectorContract, createRoCrateMetadata, createWorkflowTrace } from "./publicationBundle.js";
import { DatasetProfile, PreCheckResult, QualityReport, ValidationResult } from "./types.js";

const profile: DatasetProfile = {
  rowCount: 2,
  columnCount: 2,
  duplicateRowCount: 0,
  columns: [
    { name: "ID", normalizedName: "id", datatype: "integer", missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["1", "2"] },
    { name: "Name", normalizedName: "name", datatype: "string", missingCount: 0, nonEmptyCount: 2, distinctCount: 2, examples: ["A", "B"] }
  ]
};

const preCheck: PreCheckResult = {
  encoding: "utf-8",
  delimiter: ",",
  hasBom: false,
  header: ["ID", "Name"],
  rowCount: 2,
  columnCount: 2,
  malformedRowCount: 0,
  emptyColumnNames: []
};

const qualityBefore: QualityReport = { technical: 0.8, completeness: 0.8, consistency: 0.8, metadata: 0.3, overall: 0.7, metrics: {} };
const qualityAfter: QualityReport = { technical: 1, completeness: 1, consistency: 1, metadata: 0.8, overall: 0.95, metrics: {} };
const validationAfter: ValidationResult = { csvwConformant: true, shaclConformant: true, issues: [] };

test("creates a frictionless datapackage from the schema profile", () => {
  const datapackage = createFrictionlessDataPackage({ jobId: "job-1", title: "Example Dataset", description: "Demo", profile, preCheck });
  assert.equal(datapackage.profile, "data-package");
  assert.equal(datapackage.resources[0].schema.fields[0].type, "integer");
});

test("creates RO-Crate metadata with dataset root", () => {
  const crate = createRoCrateMetadata({ jobId: "job-1", title: "Example", description: "Demo" });
  assert.equal(crate["@graph"][1]["@type"], "Dataset");
});

test("creates deterministic connector contract", () => {
  const contract = createPortalConnectorContract();
  assert.equal(contract.requiredOperations[0].sideEffects, false);
  assert.equal(contract.requiredOperations[1].sideEffects, true);
});

test("creates workflow trace and evaluation snapshot", () => {
  const trace = createWorkflowTrace({ jobId: "job-1", runLog: [{ step: "x", status: "completed", timestamp: "2026-01-01T00:00:00Z" }], reviewedSuggestions: [] });
  assert.equal(trace.eventCount, 1);
  const snapshot = createEvaluationSnapshot({ qualityBefore, qualityAfter, validationAfter, reviewedSuggestions: [] });
  assert.equal(snapshot.measures.qualityDelta, 0.25);
});
