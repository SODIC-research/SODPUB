import test from "node:test";
import assert from "node:assert/strict";
import { createStudyAllocation, scoreStudyRepair, type StudyReference } from "./studyScoring.js";

const original = { header: ["id", "amount "], rows: [["a", " 1 "], ["b", "2"], ["c", "03/04"]] };
const sourceSha256 = "a".repeat(64);
const reference = (): StudyReference => ({
  schemaVersion: "sodpub-study-reference-1", datasetId: "fixture", sourceSha256, assessors: ["assessor-a", "assessor-b"], adjudication: "Synthetic test judgments; not human study observations", rowIdColumn: 0,
  targets: [
    { kind: "header", columnIndex: 0, before: "id", classification: "clean", acceptedValues: ["id"], evidence: "Identifier field" },
    { kind: "header", columnIndex: 1, before: "amount ", classification: "defect", acceptedValues: ["amount"], origin: "seeded", evidence: "Test schema" },
    ...original.rows.map(([rowId]) => ({ kind: "cell" as const, rowId, columnIndex: 0, before: rowId, classification: "clean" as const, acceptedValues: [rowId], evidence: "Immutable alignment ID" })),
    { kind: "cell", rowId: "a", columnIndex: 1, before: " 1 ", classification: "defect", acceptedValues: ["1", "1.0"], origin: "natural", evidence: "Hypothetical independent source value" },
    { kind: "cell", rowId: "b", columnIndex: 1, before: "2", classification: "clean", acceptedValues: ["2", "2.0"], evidence: "Hypothetical independent source value" },
    { kind: "cell", rowId: "c", columnIndex: 1, before: "03/04", classification: "ambiguous", acceptedValues: [], evidence: "Date ordering unresolved" }
  ]
});
const score = (improved: typeof original | null, ref: unknown = reference()) => scoreStudyRepair({ original, improved, reference: ref, sourceSha256 });

test("independent study scoring counts repairs, new errors, ambiguous edits and origins separately", () => {
  const result = score({ header: ["id", "amount"], rows: [["a", "1"], ["b", "9"], ["c", "2000-03-04"]] });
  assert.equal(result.status, "scored");
  const metrics = result.scores!;
  assert.equal(metrics.overall.actualChanges, 4);
  assert.equal(metrics.overall.assessedChanges, 3);
  assert.equal(metrics.overall.correctRepairs, 2);
  assert.equal(metrics.overall.repairPrecision, 2 / 3);
  assert.equal(metrics.overall.repairRecall, 1);
  assert.equal(metrics.overall.introducedErrors, 1);
  assert.equal(metrics.overall.ambiguousChanges, 1);
  assert.equal(metrics.headers.correctRepairs, 1);
  assert.equal(metrics.cells.correctRepairs, 1);
  assert.equal(metrics.naturalDefects.correctRepairs, 1);
  assert.equal(metrics.seededDefects.correctRepairs, 1);
});

test("unchanged output is retained with zero recall and undefined precision", () => {
  const result = score(original);
  assert.equal(result.scores!.overall.repairPrecision, null);
  assert.equal(result.scores!.overall.repairRecall, 0);
  assert.equal(result.scores!.overall.introducedErrors, 0);
});

test("stable IDs allow row sorting, harmless normalization is not counted as a repair", () => {
  const result = score({ header: ["id", "amount"], rows: [["c", "03/04"], ["b", "2.0"], ["a", "1.0"]] });
  assert.equal(result.scores!.overall.correctRepairs, 2);
  assert.equal(result.scores!.overall.acceptableNonRepairChanges, 1);
  assert.equal(result.scores!.overall.introducedErrors, 0);
  assert.equal(result.scores!.overall.repairPrecision, 2 / 3);
});

test("missing, structurally changed and duplicate-ID output stays unscorable", () => {
  for (const output of [null, { ...original, rows: original.rows.slice(1) }, { ...original, rows: [original.rows[0], original.rows[0], original.rows[2]] }, { header: ["id"], rows: [["a"], ["b"], ["c"]] }]) {
    const result = score(output);
    assert.equal(result.status, "unscorable");
    assert.equal(result.scores, null);
    assert.equal(result.knownReferenceDefects, 2);
  }
});

test("reference rejects incomplete, inconsistent and source-mismatched judgments", () => {
  const cases = [
    { ...reference(), sourceSha256: "b".repeat(64) },
    { ...reference(), assessors: ["same", "same"] },
    { ...reference(), targets: reference().targets.slice(1) },
    { ...reference(), targets: reference().targets.map((target, index) => index === 1 ? { ...target, before: "wrong" } : target) },
    { ...reference(), targets: reference().targets.map((target, index) => index === 1 ? { ...target, acceptedValues: ["amount "] } : target) },
    { ...reference(), targets: reference().targets.map((target, index) => index === 2 ? { ...target, acceptedValues: ["a", "renamed-id"] } : target) },
    { ...reference(), targets: reference().targets.map((target, index) => index === 7 ? reference().targets[0] : target) }
  ];
  for (const ref of cases) assert.throws(() => score(original, ref), /Invalid study reference/);
});

test("a clean reference has undefined recall, not a perfect repair result", () => {
  const clean = reference();
  clean.targets = clean.targets.map((target) => target.classification === "defect" ? { ...target, classification: "clean", origin: undefined, acceptedValues: [target.before] } : target);
  assert.equal(score(original, clean).scores!.overall.repairRecall, null);
});

test("seeded allocation is reproducible and balanced by participant, dataset and task position", () => {
  const allocation = createStudyAllocation("pilot-seed");
  assert.deepEqual(allocation, createStudyAllocation("pilot-seed"));
  assert.notDeepEqual(allocation.assignments, createStudyAllocation("another-seed").assignments);
  assert.equal(allocation.assignments.length, 36);
  for (const field of ["participantId", "datasetId", "taskOrder"] as const) {
    for (const value of new Set(allocation.assignments.map((row) => row[field]))) {
      const matching = allocation.assignments.filter((row) => row[field] === value);
      for (const condition of ["A", "B", "C"]) assert.equal(matching.filter((row) => row.condition === condition).length, 2);
    }
  }
  for (const participant of new Set(allocation.assignments.map((row) => row.participantId))) assert.equal(new Set(allocation.assignments.filter((row) => row.participantId === participant).map((row) => row.datasetId)).size, 6);
  assert.throws(() => createStudyAllocation(" "), /seed/);
});
