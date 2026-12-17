import { DatasetProfile } from "./types.js";

export type DataDictionaryEntry = {
  column: string;
  normalizedName: string;
  datatype: string;
  description: string;
  required: boolean;
  exampleValues?: string[];
  stewardNote?: string;
  unit?: string | null;
  controlledVocabulary?: string | null;
  reviewed?: boolean;
};

export type DataDictionaryDraft = {
  schemaVersion: string;
  generatedAt: string;
  dictionary: DataDictionaryEntry[];
  completionStatus: string;
  rule?: string;
};

export const createDataDictionaryStewardshipPlan = () => ({
  schemaVersion: "sodpub-data-dictionary-stewardship-plan-1.31.0",
  generatedAt: new Date().toISOString(),
  workflow: [
    {
      step: "inspect-generated-draft",
      role: "data-steward",
      evidence: "preview/data-dictionary-draft.json"
    },
    {
      step: "complete-semantic-descriptions",
      role: "data-steward",
      evidence: "dictionary/data-dictionary-change-log.json"
    },
    {
      step: "verify-units-and-vocabularies",
      role: "data-steward",
      evidence: "dictionary/controlled-vocabulary-hint-index.json"
    },
    {
      step: "approve-dictionary",
      role: "data-steward",
      evidence: "dictionary/data-dictionary-approval-state.json"
    }
  ],
  policy: "The generated data dictionary is a draft. Human verification is required before it is used as publication metadata."
});

export const createControlledVocabularyHintIndex = (profile: DatasetProfile) => ({
  schemaVersion: "sodpub-controlled-vocabulary-hint-index-1.31.0",
  generatedAt: new Date().toISOString(),
  hints: profile.columns.map((column) => {
    const name = column.normalizedName.toLowerCase();
    const suggestions = [];
    if (name.includes("theme") || name.includes("category") || name.includes("kategorie")) suggestions.push("EU Data Theme or local SKOS concept scheme");
    if (name.includes("license") || name.includes("lizenz")) suggestions.push("SPDX license identifier or controlled license URI");
    if (name.includes("ags") || name.includes("gemeinde")) suggestions.push("AGS/Gemeindeschlüssel controlled identifier list");
    if (name.includes("nuts")) suggestions.push("NUTS controlled regional code list");
    if (name.includes("date") || name.includes("datum")) suggestions.push("ISO 8601 date format");
    return {
      column: column.name,
      normalizedName: column.normalizedName,
      datatype: column.datatype,
      suggestions,
      priority: suggestions.length > 0 ? "review" : "optional"
    };
  })
});

export const createDataDictionaryCompletenessReport = (draft: DataDictionaryDraft) => {
  const entries = draft.dictionary ?? [];
  const completeEntries = entries.filter((entry) => {
    const descriptionComplete = Boolean(entry.description && !entry.description.includes("Description should be completed"));
    const datatypeComplete = Boolean(entry.datatype);
    const reviewed = entry.reviewed === true;
    return descriptionComplete && datatypeComplete && reviewed;
  });
  const missingDescriptions = entries.filter((entry) => !entry.description || entry.description.includes("Description should be completed")).map((entry) => entry.column);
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

export const createDataDictionaryApprovalState = (draft: DataDictionaryDraft) => {
  const report = createDataDictionaryCompletenessReport(draft);
  return {
    schemaVersion: "sodpub-data-dictionary-approval-state-1.31.0",
    generatedAt: new Date().toISOString(),
    state: report.readyForPublicationMetadata ? "approved-for-publication-metadata" : "steward-review-required",
    completeness: report.completeness,
    blockingColumns: Array.from(new Set([...report.missingDescriptions, ...report.notReviewed])),
    requiredRole: "data-steward"
  };
};

export const createDataDictionaryChangeTemplate = () => ({
  schemaVersion: "sodpub-data-dictionary-change-template-1.31.0",
  generatedAt: new Date().toISOString(),
  fields: {
    column: "string",
    description: "string",
    datatype: "string",
    required: "boolean",
    unit: "string|null",
    controlledVocabulary: "string|null",
    reviewed: "boolean",
    actor: "string",
    rationale: "string"
  },
  rule: "Every data dictionary update should include actor and rationale."
});

export const createDataDictionaryApiContract = () => ({
  schemaVersion: "sodpub-data-dictionary-api-contract-1.31.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/data-dictionary",
      purpose: "Read the dictionary draft, stewardship plan, completeness report, vocabulary hints, approval state, and change log."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/data-dictionary/update",
      purpose: "Update one dictionary entry and recompute completeness and approval state.",
      body: {
        column: "string",
        description: "string",
        datatype: "string",
        required: "boolean",
        unit: "string|null",
        controlledVocabulary: "string|null",
        reviewed: "boolean",
        actor: "string",
        rationale: "string"
      }
    }
  ],
  security: "Dictionary updates require a data-steward or admin role when API role enforcement is enabled."
});

export const createDataDictionaryChangeLog = () => ({
  schemaVersion: "sodpub-data-dictionary-change-log-1.31.0",
  generatedAt: new Date().toISOString(),
  changes: []
});
