import { createHash } from "node:crypto";

export type StudyTable = { header: string[]; rows: string[][] };
type ReferenceTarget = {
  kind: "header" | "cell"; columnIndex: number; rowId?: string; before: string;
  classification: "clean" | "defect" | "ambiguous"; acceptedValues: string[];
  origin?: "natural" | "seeded"; evidence: string;
};
export type StudyReference = {
  schemaVersion: "sodpub-study-reference-1"; datasetId: string; sourceSha256: string;
  assessors: string[]; adjudication: string; rowIdColumn: number; targets: ReferenceTarget[];
};
const key = (target: Pick<ReferenceTarget, "kind" | "rowId" | "columnIndex">) => JSON.stringify([target.kind, target.rowId ?? null, target.columnIndex]);
const fail = (message: string): never => { throw new Error("Invalid study reference: " + message); };
const nonempty = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;
const rate = (numerator: number, denominator: number) => denominator === 0 ? null : numerator / denominator;

const indexRows = (table: StudyTable, idColumn: number) => {
  if (table.header.length <= idColumn || table.rows.some((row) => row.length !== table.header.length)) throw new Error("Table width changed or malformed rows found");
  const index = new Map<string, string[]>();
  for (const row of table.rows) {
    const id = row[idColumn];
    if (!nonempty(id) || index.has(id)) throw new Error("Row IDs must be non-empty and unique");
    index.set(id, row);
  }
  return index;
};

/** Independent reference judgments are supplied by assessors, never inferred from SODPUB proposals. */
export const validateStudyReference = (value: unknown, original: StudyTable, sourceSha256: string): StudyReference => {
  if (!value || typeof value !== "object") return fail("expected an object");
  const reference = value as StudyReference;
  if (reference.schemaVersion !== "sodpub-study-reference-1" || !nonempty(reference.datasetId)) return fail("schema version or dataset ID");
  if (!/^[a-f0-9]{64}$/.test(reference.sourceSha256) || reference.sourceSha256 !== sourceSha256) return fail("source hash does not match the original file");
  if (!Array.isArray(reference.assessors) || reference.assessors.length < 2 || reference.assessors.some((id) => !nonempty(id)) || new Set(reference.assessors).size !== reference.assessors.length || !nonempty(reference.adjudication)) return fail("two distinct assessor IDs and an adjudication note are required");
  if (!Number.isInteger(reference.rowIdColumn) || reference.rowIdColumn < 0 || reference.rowIdColumn >= original.header.length) return fail("rowIdColumn");
  const rows = indexRows(original, reference.rowIdColumn);
  if (!Array.isArray(reference.targets) || reference.targets.length !== original.header.length * (original.rows.length + 1)) return fail("every header and cell needs a judgment, including clean and ambiguous targets");
  const seen = new Set<string>();
  for (const target of reference.targets) {
    if (!target || !["header", "cell"].includes(target.kind) || !Number.isInteger(target.columnIndex) || target.columnIndex < 0 || target.columnIndex >= original.header.length) return fail("target coordinates");
    if ((target.kind === "header" && target.rowId !== undefined) || (target.kind === "cell" && (typeof target.rowId !== "string" || !rows.has(target.rowId)))) return fail("target row ID");
    if (seen.has(key(target))) return fail("duplicate target");
    seen.add(key(target));
    const before = target.kind === "header" ? original.header[target.columnIndex] : rows.get(target.rowId!)![target.columnIndex];
    if (target.before !== before) return fail("reference before-value differs from source at " + key(target));
    if (!["clean", "defect", "ambiguous"].includes(target.classification) || !Array.isArray(target.acceptedValues) || target.acceptedValues.some((item) => typeof item !== "string") || new Set(target.acceptedValues).size !== target.acceptedValues.length || !nonempty(target.evidence)) return fail("target judgment, accepted values or evidence");
    if (target.classification !== "ambiguous" && target.acceptedValues.length === 0) return fail("unambiguous targets need accepted values");
    if (target.classification === "clean" && !target.acceptedValues.includes(before)) return fail("clean source value must be acceptable");
    if (target.classification === "defect" && (target.acceptedValues.includes(before) || !["natural", "seeded"].includes(target.origin!))) return fail("defects require origin and a genuine correction");
    if (target.classification !== "defect" && target.origin !== undefined) return fail("origin applies only to known defects");
    if (target.kind === "cell" && target.columnIndex === reference.rowIdColumn && (target.classification !== "clean" || target.acceptedValues.length !== 1 || target.acceptedValues[0] !== before)) return fail("alignment IDs must remain unchanged and unambiguous");
  }
  return reference;
};

const summarizeTargets = (targets: ReferenceTarget[], finalValue: (target: ReferenceTarget) => string) => {
  const counts = { targets: targets.length, actualChanges: 0, assessedChanges: 0, ambiguousTargets: 0, ambiguousChanges: 0, knownDefects: 0, correctRepairs: 0, incorrectChanges: 0, acceptableNonRepairChanges: 0, previouslyCorrectTargets: 0, introducedErrors: 0 };
  for (const target of targets) {
    const final = finalValue(target);
    const changed = final !== target.before;
    if (changed) counts.actualChanges++;
    if (target.classification === "ambiguous") {
      counts.ambiguousTargets++;
      if (changed) counts.ambiguousChanges++;
      continue;
    }
    if (changed) counts.assessedChanges++;
    const acceptable = target.acceptedValues.includes(final);
    if (target.classification === "defect") {
      counts.knownDefects++;
      if (acceptable) counts.correctRepairs++;
    } else {
      counts.previouslyCorrectTargets++;
      if (!acceptable) counts.introducedErrors++;
      else if (changed) counts.acceptableNonRepairChanges++;
    }
    if (changed && !acceptable) counts.incorrectChanges++;
  }
  return { ...counts, repairPrecision: rate(counts.correctRepairs, counts.assessedChanges), repairRecall: rate(counts.correctRepairs, counts.knownDefects), introducedErrorRate: rate(counts.introducedErrors, counts.previouslyCorrectTargets) };
};

export const scoreStudyRepair = (input: { original: StudyTable; improved: StudyTable | null; reference: unknown; sourceSha256: string; outputIssue?: string }) => {
  const reference = validateStudyReference(input.reference, input.original, input.sourceSha256);
  const base = { schemaVersion: "sodpub-independent-repair-score-1", datasetId: reference.datasetId, sourceSha256: input.sourceSha256, method: "sodpub-reference-repair-1", alignment: { method: "stable-row-id", columnIndex: reference.rowIdColumn }, knownReferenceDefects: reference.targets.filter((target) => target.classification === "defect").length };
  let rows: Map<string, string[]>;
  try {
    if (!input.improved) throw new Error(input.outputIssue ?? "No output was produced");
    if (input.improved.header.length !== input.original.header.length) throw new Error("Column count changed; preserve column positions for this study condition");
    rows = indexRows(input.improved, reference.rowIdColumn);
    const originalRows = indexRows(input.original, reference.rowIdColumn);
    if (rows.size !== originalRows.size || [...originalRows.keys()].some((id) => !rows.has(id))) throw new Error("Rows or alignment IDs were added, removed or changed");
  } catch (error) {
    return { ...base, status: "unscorable" as const, reason: error instanceof Error ? error.message : String(error), scores: null };
  }
  const finalValue = (target: ReferenceTarget) => target.kind === "header" ? input.improved!.header[target.columnIndex] : rows.get(target.rowId!)![target.columnIndex];
  return {
    ...base, status: "scored" as const, reason: null,
    scores: {
      overall: summarizeTargets(reference.targets, finalValue),
      headers: summarizeTargets(reference.targets.filter((target) => target.kind === "header"), finalValue),
      cells: summarizeTargets(reference.targets.filter((target) => target.kind === "cell"), finalValue),
      naturalDefects: summarizeTargets(reference.targets.filter((target) => target.origin === "natural"), finalValue),
      seededDefects: summarizeTargets(reference.targets.filter((target) => target.origin === "seeded"), finalValue)
    }
  };
};

/** Balanced pilot allocation; only anonymous slots are generated, never participant observations. */
export const createStudyAllocation = (seed: string) => {
  if (!nonempty(seed)) throw new Error("A non-empty allocation seed is required");
  let counter = 0;
  const shuffle = <T>(values: T[]) => {
    const output = [...values];
    for (let index = output.length - 1; index > 0; index--) {
      const bound = Math.floor(0x100000000 / (index + 1)) * (index + 1);
      let draw: number;
      do { draw = createHash("sha256").update(seed + "\0" + counter++).digest().readUInt32BE(0); } while (draw >= bound);
      const selected = draw % (index + 1);
      [output[index], output[selected]] = [output[selected], output[index]];
    }
    return output;
  };
  const participants = shuffle(["P1", "P2", "P3", "P4", "P5", "P6"]);
  const datasets = shuffle(["D1", "D2", "D3", "D4", "D5", "D6"]);
  const orders = ["ABCABC", "BCABCA", "CABCAB", "ACBACB", "CBACBA", "BACBAC"];
  return {
    schemaVersion: "sodpub-pilot-allocation-1", status: "planned", seed,
    conditions: { A: "ad-hoc tools (freeze names/versions)", B: "portal-native workflow (freeze portal/version)", C: "SODPUB local orchestration with individual review" },
    assignments: participants.flatMap((participantId, row) => [...orders[row]].map((condition, position) => ({ participantId, datasetId: datasets[position], condition, taskOrder: position + 1 })))
  };
};
