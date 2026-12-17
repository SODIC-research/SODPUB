export type StewardWorkbenchInput = {
  jobId: string;
  dictionaryCompleteness?: number | null;
  metadataCompleteness?: number | null;
  metadataReady?: boolean | null;
  dictionaryReady?: boolean | null;
  dictionaryBlockingColumns?: string[];
  metadataBlockingFields?: string[];
};

export const createStewardWorkbenchState = (input: StewardWorkbenchInput) => ({
  schemaVersion: "sodpub-steward-workbench-state-1.44.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  dictionary: {
    completeness: input.dictionaryCompleteness ?? null,
    ready: input.dictionaryReady ?? false,
    blockingColumns: input.dictionaryBlockingColumns ?? []
  },
  publicationMetadata: {
    completeness: input.metadataCompleteness ?? null,
    ready: input.metadataReady ?? false,
    blockingFields: input.metadataBlockingFields ?? []
  },
  currentFocus: input.metadataReady === false ? "publication-metadata" : input.dictionaryReady === false ? "data-dictionary" : "ready-for-refresh",
  state: input.metadataReady && input.dictionaryReady ? "stewardship-complete" : "steward-action-required"
});

export const createDictionaryEditFormSchema = () => ({
  schemaVersion: "sodpub-dictionary-edit-form-schema-1.44.0",
  generatedAt: new Date().toISOString(),
  fields: [
    { field: "column", type: "string", required: true, immutable: true },
    { field: "description", type: "textarea", required: true },
    { field: "datatype", type: "string", required: true },
    { field: "required", type: "boolean", required: true },
    { field: "unit", type: "string|null", required: false },
    { field: "controlledVocabulary", type: "string|null", required: false },
    { field: "reviewed", type: "boolean", required: true },
    { field: "actor", type: "string", required: true },
    { field: "rationale", type: "textarea", required: true }
  ],
  endpoint: "POST /api/jobs/:jobId/data-dictionary/update"
});

export const createPublicationMetadataEditFormSchema = () => ({
  schemaVersion: "sodpub-publication-metadata-edit-form-schema-1.44.0",
  generatedAt: new Date().toISOString(),
  fields: [
    { field: "title", type: "string", required: true },
    { field: "description", type: "textarea", required: true },
    { field: 'metadataLanguage', type: 'language-tag|null', required: false },
    { field: 'translations', type: 'language-text-list', required: false, maxItems: 12 },
    { field: "publisher", type: "string", required: true },
    { field: "license", type: "string|null", required: true },
    { field: "keywords", type: "string[]", required: false },
    { field: "themes", type: "string[]", required: false },
    { field: "landingPage", type: "url|null", required: false },
    { field: "contactPoint", type: "string|null", required: false },
    { field: "reviewed", type: "boolean", required: true },
    { field: "actor", type: "string", required: true },
    { field: "rationale", type: "textarea", required: true }
  ],
  endpoint: "POST /api/jobs/:jobId/publication-metadata/update"
});

export const createStewardEditValidationRules = () => ({
  schemaVersion: "sodpub-steward-edit-validation-rules-1.44.0",
  generatedAt: new Date().toISOString(),
  rules: [
    { id: "actor-required", severity: "violation", description: "Every steward edit must include an actor." },
    { id: "rationale-required", severity: "violation", description: "Every steward edit must include a rationale." },
    { id: "description-required", severity: "violation", description: "Dictionary entries need a non-empty description before review." },
    { id: "license-required", severity: "violation", description: "Publication metadata needs a license before harvesting approval." },
    { id: "reviewed-explicit", severity: "warning", description: "Reviewed state should be explicit and not inferred from completeness alone." }
  ]
});

export const createStewardEditSessionTemplate = () => ({
  schemaVersion: "sodpub-steward-edit-session-template-1.44.0",
  generatedAt: new Date().toISOString(),
  session: {
    actor: null,
    startedAt: "ISO-8601 timestamp",
    dictionaryEdits: [],
    publicationMetadataEdits: [],
    completedAt: null,
    outcome: "open|completed|abandoned"
  }
});

export const createStewardWorkbenchReadiness = (input: StewardWorkbenchInput) => {
  const checks = [
    { check: "dictionary-artifacts-available", passed: input.dictionaryCompleteness !== null && input.dictionaryCompleteness !== undefined },
    { check: "metadata-artifacts-available", passed: input.metadataCompleteness !== null && input.metadataCompleteness !== undefined },
    { check: "metadata-completeness-observable", passed: typeof input.metadataCompleteness === "number" },
    { check: "dictionary-completeness-observable", passed: typeof input.dictionaryCompleteness === "number" }
  ];
  return {
    schemaVersion: "sodpub-steward-workbench-readiness-1.44.0",
    generatedAt: new Date().toISOString(),
    ready: checks.every((check) => check.passed),
    checks
  };
};

export const createStewardWorkbenchApiContract = () => ({
  schemaVersion: "sodpub-steward-workbench-api-contract-1.44.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/steward-workbench",
      purpose: "Read steward workbench state, dictionary and publication metadata edit schemas, validation rules, readiness, and current stewardship artifacts."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/data-dictionary/update",
      purpose: "Update a steward-reviewed data dictionary entry."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/publication-metadata/update",
      purpose: "Update steward-reviewed publication metadata."
    }
  ],
  frontendRule: "Expose the steward workbench next to preview and action-center panels so curation can happen without opening raw JSON artifacts."
});

export const createStewardWorkbenchAuditTemplate = () => ({
  schemaVersion: "sodpub-steward-workbench-audit-template-1.44.0",
  generatedAt: new Date().toISOString(),
  events: [
    { eventType: "steward_workbench.opened", payload: ["jobId", "actor|null"] },
    { eventType: "data_dictionary.entry.updated", payload: ["column", "actor", "rationale"] },
    { eventType: "publication_metadata.updated", payload: ["actor", "reviewed", "rationale"] }
  ]
});
