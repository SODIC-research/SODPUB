import test from "node:test";
import assert from "node:assert/strict";
import { compareRuntimeEquivalenceSignatures, createRuntimeEquivalenceDifferencePolicy, createRuntimeEquivalenceExecutionPlan, createRuntimeEquivalenceHarness, createRuntimeEquivalenceHarnessApiContract, createRuntimeEquivalenceSignature } from "./runtimeEquivalenceHarness.js";

const baseInput = {
  jobId: "job-1",
  runtimeMode: "local-api" as const,
  improvedCsvSha256: "abc123",
  manifestArtifactCount: 260,
  qualityBefore: { technical: 1, completeness: 0.8, consistency: 0.6, metadata: 0.6, overall: 0.75, metrics: {} },
  qualityAfter: { technical: 1, completeness: 0.9, consistency: 0.9, metadata: 0.9, overall: 0.925, metrics: {} },
  validationAfter: { csvwConformant: true, shaclConformant: true, issues: [] },
  reviewedSuggestions: [
    { id: "s1", rowIndex: 0, column: "value", oldValue: "1,2", newValue: "1.2", rule: "value.normalize_decimal", confidence: 0.9, accepted: true }
  ],
  runLog: [
    { step: "start", status: "completed" as const, timestamp: "2026-01-01T00:00:00.000Z", details: {} }
  ]
};

test("creates runtime equivalence harness", () => {
  const harness = createRuntimeEquivalenceHarness();
  assert.ok(harness.strictDimensions.includes("improvedCsvSha256"));
  assert.ok(harness.comparedDimensions.some((dimension) => dimension.includes("quality")));
});

test("creates runtime equivalence signature", () => {
  const signature = createRuntimeEquivalenceSignature(baseInput);
  assert.equal(signature.signature.qualityDelta, 0.175);
  assert.equal(signature.signature.acceptedSuggestionCount, 1);
  assert.equal(signature.signature.normalizedRunLogStates[0], "completed");
});

test("compares equivalent signatures", () => {
  const local = createRuntimeEquivalenceSignature(baseInput);
  const candidate = createRuntimeEquivalenceSignature({ ...baseInput, runtimeMode: "zeebe-dispatch" });
  const result = compareRuntimeEquivalenceSignatures(local, candidate);
  assert.equal(result.passed, true);
  assert.equal(result.decision, "equivalent");
});

test("detects non-equivalent signatures", () => {
  const local = createRuntimeEquivalenceSignature(baseInput);
  const candidate = createRuntimeEquivalenceSignature({ ...baseInput, runtimeMode: "zeebe-dispatch", improvedCsvSha256: "different" });
  const result = compareRuntimeEquivalenceSignatures(local, candidate);
  assert.equal(result.passed, false);
  assert.ok(result.strictComparisons.some((comparison) => comparison.dimension === "improvedCsvSha256" && comparison.passed === false));
});

test("creates difference policy, execution plan, and API contract", () => {
  const policy = createRuntimeEquivalenceDifferencePolicy();
  const plan = createRuntimeEquivalenceExecutionPlan();
  const contract = createRuntimeEquivalenceHarnessApiContract();
  assert.ok(policy.nonNegotiableDifferences.some((difference) => difference.includes("checksum")));
  assert.ok(plan.steps.some((step) => step.step === "compare-signatures"));
  assert.ok(contract.endpoints.some((endpoint) => endpoint.path.includes("runtime-equivalence/compare")));
});
