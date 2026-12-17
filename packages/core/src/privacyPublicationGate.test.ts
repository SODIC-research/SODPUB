import test from "node:test";
import assert from "node:assert/strict";
import { createDataProtectionImpactNote, createPersonalDataPatternReport, createPrivacyAuditApiContract, createPrivacyReviewWorkflow, createPublicationPrivacyGate, createQuasiIdentifierRiskScore, createRedactionDecisionTemplate, createSensitiveColumnEvidence } from "./privacyPublicationGate.js";
import { DatasetProfile } from "./types.js";

const parsed = {
  delimiter: ",",
  header: ["email", "plz", "health_status"],
  records: [
    { email: "a@example.org", plz: "09111", health_status: "diagnosis-a" },
    { email: "b@example.org", plz: "09112", health_status: "diagnosis-b" },
    { email: "c@example.org", plz: "09113", health_status: "diagnosis-c" }
  ],
  rows: [],
  raw: "",
  hasBom: false
};

const profile: DatasetProfile = {
  rowCount: 3,
  columnCount: 3,
  duplicateRowCount: 0,
  columns: [
    { name: "email", normalizedName: "email", datatype: "string", missingCount: 0, nonEmptyCount: 3, distinctCount: 3, examples: ["a@example.org"] },
    { name: "plz", normalizedName: "plz", datatype: "string", missingCount: 0, nonEmptyCount: 3, distinctCount: 3, examples: ["09111"] },
    { name: "health_status", normalizedName: "health_status", datatype: "string", missingCount: 0, nonEmptyCount: 3, distinctCount: 3, examples: ["diagnosis-a"] }
  ]
};

test("creates personal data pattern report", () => {
  const report = createPersonalDataPatternReport(parsed, profile);
  assert.ok(report.highRiskColumns.includes("email"));
  assert.ok(report.highRiskColumns.includes("health_status"));
  assert.equal(report.scannedRows, 3);
});

test("creates quasi identifier risk score", () => {
  const score = createQuasiIdentifierRiskScore(profile);
  assert.equal(score.overallRisk, "high");
  assert.ok(score.highRiskColumns.length > 0);
});

test("creates sensitive column evidence", () => {
  const evidence = createSensitiveColumnEvidence(profile);
  assert.ok(evidence.evidence.some((item) => item.column === "health_status"));
});

test("creates publication privacy gate", () => {
  const personal = createPersonalDataPatternReport(parsed, profile);
  const quasi = createQuasiIdentifierRiskScore(profile);
  const gate = createPublicationPrivacyGate(personal, quasi);
  assert.equal(gate.state, "blocked");
  assert.equal(gate.mayPublishAutomatically, false);
});

test("creates privacy workflow, redaction decision template, impact note, and API contract", () => {
  const personal = createPersonalDataPatternReport(parsed, profile);
  const quasi = createQuasiIdentifierRiskScore(profile);
  const gate = createPublicationPrivacyGate(personal, quasi);
  const workflow = createPrivacyReviewWorkflow();
  const template = createRedactionDecisionTemplate(personal, quasi);
  const note = createDataProtectionImpactNote(gate);
  const contract = createPrivacyAuditApiContract();
  assert.ok(workflow.requiredDecisionFields.includes("rationale"));
  assert.ok(template.affectedColumns.includes("email"));
  assert.equal(note.required, true);
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("privacy")));
});
