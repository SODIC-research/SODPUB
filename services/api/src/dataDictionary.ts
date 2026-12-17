import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { MetadataRevisionConflict, withMetadataLock } from "./metadataMutation.js";
import { markPackageStale } from "./packageRefresh.js";
import { metadataHash } from "./officialMetadataValidation.js";

type DictionaryEntry = {
  column: string;
  normalizedName?: string;
  datatype: string;
  description: string;
  required: boolean;
  exampleValues?: string[];
  stewardNote?: string;
  unit?: string | null;
  controlledVocabulary?: string | null;
  reviewed?: boolean;
};

type DictionaryDraft = {
  schemaVersion: string;
  generatedAt: string;
  dictionary: DictionaryEntry[];
  completionStatus: string;
  rule?: string;
};

const completenessReport = (draft: DictionaryDraft) => {
  const entries = draft.dictionary ?? [];
  const completeEntries = entries.filter((entry) => {
    const descriptionComplete = Boolean(entry.description?.trim() && !entry.description.includes("Description should be completed"));
    const datatypeComplete = Boolean(entry.datatype?.trim());
    const reviewed = entry.reviewed === true;
    return descriptionComplete && datatypeComplete && reviewed;
  });
  const missingDescriptions = entries.filter((entry) => !entry.description?.trim() || entry.description.includes("Description should be completed")).map((entry) => entry.column);
  const notReviewed = entries.filter((entry) => entry.reviewed !== true).map((entry) => entry.column);
  return {
    schemaVersion: "sodpub-data-dictionary-completeness-report-1.31.0",
    generatedAt: new Date().toISOString(),
    totalColumns: entries.length,
    completeColumns: completeEntries.length,
    completeness: entries.length === 0 ? 0 : Number((completeEntries.length / entries.length).toFixed(3)),
    missingDescriptions,
    notReviewed,
    readyForPublicationMetadata: entries.length > 0 && completeEntries.length === entries.length
  };
};

const approvalState = (draft: DictionaryDraft) => {
  const report = completenessReport(draft);
  return {
    schemaVersion: "sodpub-data-dictionary-approval-state-1.31.0",
    generatedAt: new Date().toISOString(),
    state: report.readyForPublicationMetadata ? "approved-for-publication-metadata" : "steward-review-required",
    completeness: report.completeness,
    blockingColumns: Array.from(new Set([...report.missingDescriptions, ...report.notReviewed])),
    requiredRole: "data-steward"
  };
};

/** Caller takes the job lock when combining this observation with other evidence. */
export const readDataDictionaryState = async (jobDir: string) => {
  const bytes = await readFile(path.join(jobDir, "preview", "data-dictionary-draft.json"));
  const draft = JSON.parse(bytes.toString("utf8")) as DictionaryDraft;
  if (!Array.isArray(draft.dictionary) || draft.dictionary.length === 0) throw new Error("Dictionary draft is empty or invalid");
  if (!draft.dictionary.every(entry => entry && typeof entry.column === "string" && typeof entry.description === "string" && typeof entry.datatype === "string")) throw new Error("Invalid dictionary column definition");
  return { draft, draftRevision: metadataHash(bytes), completenessReport: completenessReport(draft), approvalState: approvalState(draft) };
};

export const updateDataDictionaryEntry = async (jobDir: string, input: Record<string, unknown>) => withMetadataLock(jobDir, async () => {
  const column = String(input.column ?? "");
  const actor = String(input.actor ?? "");
  const rationale = String(input.rationale ?? "");
  if (!column || !actor || !rationale) {
    throw new Error("column, actor, and rationale are required");
  }

  const draftPath = path.join(jobDir, "preview", "data-dictionary-draft.json");
  const changeLogPath = path.join(jobDir, "dictionary", "data-dictionary-change-log.json");
  const current = await readDataDictionaryState(jobDir);
  if (input.draftRevision !== undefined && input.draftRevision !== current.draftRevision) throw new MetadataRevisionConflict("Dictionary changed. Reload before saving.");
  const draft = current.draft;
  if (input.columnIndex !== undefined && (!Number.isInteger(input.columnIndex) || Number(input.columnIndex) < 0 || Number(input.columnIndex) >= draft.dictionary.length)) throw new Error("Invalid dictionary column position");
  if (input.columnIndex === undefined && draft.dictionary.filter(item => item.column === column).length > 1) throw new Error("Ambiguous dictionary column; supply columnIndex and draftRevision");
  const entry = input.columnIndex === undefined ? draft.dictionary.find((item) => item.column === column) : draft.dictionary[Number(input.columnIndex)];
  if (entry && entry.column !== column) throw new Error("Dictionary column name and position do not match");
  if (!entry) {
    throw new Error(`Unknown dictionary column: ${column}`);
  }

  const before = { ...entry };
  if (input.reviewed !== undefined && typeof input.reviewed !== "boolean") throw new Error("reviewed must be boolean");
  if (input.description !== undefined) entry.description = String(input.description);
  if (input.datatype !== undefined) entry.datatype = String(input.datatype);
  if (input.required !== undefined) entry.required = Boolean(input.required);
  if (input.unit !== undefined) entry.unit = input.unit === null ? null : String(input.unit);
  if (input.controlledVocabulary !== undefined) entry.controlledVocabulary = input.controlledVocabulary === null ? null : String(input.controlledVocabulary);
  if (input.reviewed !== undefined) entry.reviewed = Boolean(input.reviewed);
  entry.stewardNote = String(input.stewardNote ?? entry.stewardNote ?? "");
  const reviewedFields = ["description", "datatype", "required", "unit", "controlledVocabulary", "stewardNote"] as const;
  if (input.reviewed === undefined && reviewedFields.some(key => before[key] !== entry[key])) entry.reviewed = false;

  draft.generatedAt = new Date().toISOString();
  draft.completionStatus = draft.dictionary.every((item) => item.reviewed === true) ? "reviewed" : "draft";

  const log = JSON.parse(await readFile(changeLogPath, "utf-8")) as { changes?: unknown[] };
  const change = {
    changedAt: new Date().toISOString(),
    actor,
    rationale,
    column,
    before,
    after: entry
  };
  log.changes = [...(log.changes ?? []), change];

  const report = completenessReport(draft);
  const state = approvalState(draft);

  await markPackageStale(jobDir, "data dictionary entry updated");
  await writeFile(draftPath, JSON.stringify(draft, null, 2), "utf-8");
  await writeFile(changeLogPath, JSON.stringify(log, null, 2), "utf-8");
  await writeFile(path.join(jobDir, "dictionary", "data-dictionary-completeness-report.json"), JSON.stringify(report, null, 2), "utf-8");
  await writeFile(path.join(jobDir, "dictionary", "data-dictionary-approval-state.json"), JSON.stringify(state, null, 2), "utf-8");

  return { draft, change, completenessReport: report, approvalState: state };
});
