import test from "node:test";
import assert from "node:assert/strict";
import { applyReviewDecisions } from "./pipeline.js";
import { createReviewDecisionLedger, createReviewSummary } from "./reviewGovernance.js";
import { createDcatApDeFieldCoverage, createRdfContractValidation } from "./semanticValidation.js";
import { ChangeSuggestion } from "./types.js";
import { createDcat, createDcatApDe } from "./metadata.js";
import { createProvO } from "./provenance.js";
import { validateDcatMetadata } from "./shacl.js";

const suggestions: ChangeSuggestion[] = [
  {
    id: "s1",
    rowIndex: 1,
    column: "date",
    oldValue: "01.02.2026",
    newValue: "2026-02-01",
    rule: "date-normalization",
    confidence: 0.9,
    accepted: false
  },
  {
    id: "s2",
    rowIndex: 2,
    column: "amount",
    oldValue: "1,5",
    newValue: "1.5",
    rule: "decimal-normalization",
    confidence: 0.7,
    accepted: false
  }
];

test("applies review decisions with edited new values", () => {
  const reviewed = applyReviewDecisions(suggestions, [
    { suggestionId: "s1", accepted: true, rationale: "ISO date is correct" },
    { suggestionId: "s2", accepted: true, rationale: "Use normalized decimal", newValue: "1.50" }
  ]);
  assert.equal(reviewed[0].accepted, true);
  assert.equal(reviewed[1].newValue, "1.50");
  assert.ok(reviewed[1].rationale?.includes("New value edited during review"));
});

test("creates review ledger and summary", () => {
  const ledger = createReviewDecisionLedger(suggestions, [
    { suggestionId: "s1", accepted: true, rationale: "approved" },
    { suggestionId: "s2", accepted: false, rationale: "ambiguous", newValue: "1.50" }
  ]);
  assert.equal(ledger.entries.length, 2);
  assert.equal(ledger.entries[1].valueEditedDuringReview, true);

  const summary = createReviewSummary(applyReviewDecisions(suggestions, [
    { suggestionId: "s1", accepted: true, rationale: "approved" },
    { suggestionId: "s2", accepted: false, rationale: "ambiguous", newValue: "1.50" }
  ]));
  assert.equal(summary.totalSuggestions, 2);
  assert.equal(summary.accepted, 1);
  assert.equal(summary.rejected, 1);
});

test("validates RDF contract checks", async () => {
  const input = { jobId: "job", dcat: createDcat("job", "Title", "Description"), dcatApDe: createDcatApDe("job", "Title", "Description") };
  const semantic = await validateDcatMetadata(input);
  const result = createRdfContractValidation({
    ...input, prov: createProvO("job", []), shacl: semantic.reportTurtle
  });
  assert.equal(result.conformant, true);
  assert.equal(result.summary.missingErrors, 0);
});

test("creates DCAT-AP.de field coverage", () => {
  const coverage = createDcatApDeFieldCoverage(createDcatApDe("job", "Title", "Description"));
  assert.equal(coverage.requiredCoverage, 1);
});
