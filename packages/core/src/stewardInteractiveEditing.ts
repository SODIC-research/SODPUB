export type StewardInteractiveEditInput = {
  jobId: string;
  dictionaryColumns: string[];
  metadataFields: string[];
  dictionaryReady?: boolean;
  metadataReady?: boolean;
};

export const createStewardInteractiveEditPlan = (input: StewardInteractiveEditInput) => ({
  schemaVersion: "sodpub-steward-interactive-edit-plan-1.45.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  editingTargets: [
    {
      target: "data-dictionary",
      endpoint: "POST /api/jobs/:jobId/data-dictionary/update",
      editableFields: ["description", "datatype", "required", "unit", "controlledVocabulary", "reviewed", "actor", "rationale"],
      candidateRecords: input.dictionaryColumns
    },
    {
      target: "publication-metadata",
      endpoint: "POST /api/jobs/:jobId/publication-metadata/update",
      editableFields: input.metadataFields,
      candidateRecords: ["publication-metadata-draft"]
    }
  ],
  recommendedOrder: input.metadataReady ? ["data-dictionary", "package-refresh"] : ["publication-metadata", "data-dictionary", "package-refresh"],
  completionRule: "Both metadata and dictionary curation should be reviewed before release freeze."
});

export const createStewardFormDefaultValues = () => ({
  schemaVersion: "sodpub-steward-form-default-values-1.45.0",
  generatedAt: new Date().toISOString(),
  dictionary: {
    description: "",
    datatype: "string",
    required: false,
    unit: null,
    controlledVocabulary: null,
    reviewed: true,
    actor: "",
    rationale: "Steward reviewed dictionary entry."
  },
  publicationMetadata: {
    title: "",
    description: "",
    publisher: "",
    license: "CC-BY-4.0",
    keywords: "",
    themes: "",
    landingPage: "",
    contactPoint: "",
    reviewed: true,
    actor: "",
    rationale: "Steward completed publication metadata."
  }
});

export const createStewardFormSubmissionContract = () => ({
  schemaVersion: "sodpub-steward-form-submission-contract-1.45.0",
  generatedAt: new Date().toISOString(),
  submissions: [
    {
      id: "dictionary-entry",
      method: "POST",
      endpoint: "/api/jobs/:jobId/data-dictionary/update",
      requiredFields: ["column", "actor", "rationale"],
      successArtifacts: [
        "preview/data-dictionary-draft.json",
        "dictionary/data-dictionary-completeness-report.json",
        "dictionary/data-dictionary-approval-state.json",
        "dictionary/data-dictionary-change-log.json"
      ],
      postAction: "mark-package-stale"
    },
    {
      id: "publication-metadata",
      method: "POST",
      endpoint: "/api/jobs/:jobId/publication-metadata/update",
      requiredFields: ["actor", "rationale"],
      successArtifacts: [
        "metadata-stewardship/publication-metadata-draft.json",
        "metadata-stewardship/metadata-completeness-report.json",
        "metadata-stewardship/metadata-approval-state.json",
        "metadata-stewardship/metadata-change-log.json"
      ],
      postAction: "mark-package-stale"
    }
  ]
});

export const createStewardEditImpactPreview = (input: StewardInteractiveEditInput) => ({
  schemaVersion: "sodpub-steward-edit-impact-preview-1.45.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  expectedEffects: [
    {
      editType: "dictionary-entry",
      affects: ["dictionary completeness", "dictionary approval state", "publication metadata readiness"],
      requiresPackageRefresh: true
    },
    {
      editType: "publication-metadata",
      affects: ["metadata completeness", "harvesting readiness", "metadata materialization readiness"],
      requiresPackageRefresh: true
    }
  ],
  currentBlockingState: {
    dictionaryReady: input.dictionaryReady ?? false,
    metadataReady: input.metadataReady ?? false,
    dictionaryBlockingColumns: input.dictionaryColumns,
    metadataBlockingFields: input.metadataFields
  }
});

export const createStewardInlineValidationReport = (input?: { actor?: string; rationale?: string; description?: string; license?: string | null }) => {
  const issues = [];
  if (input && input.actor !== undefined && !input.actor.trim()) issues.push({ field: "actor", severity: "violation", message: "Actor is required." });
  if (input && input.rationale !== undefined && !input.rationale.trim()) issues.push({ field: "rationale", severity: "violation", message: "Rationale is required." });
  if (input && input.description !== undefined && !input.description.trim()) issues.push({ field: "description", severity: "violation", message: "Description is required." });
  if (input && input.license !== undefined && !String(input.license ?? "").trim()) issues.push({ field: "license", severity: "violation", message: "License is required." });

  return {
    schemaVersion: "sodpub-steward-inline-validation-report-1.45.0",
    generatedAt: new Date().toISOString(),
    valid: issues.length === 0,
    issues,
    rule: "The frontend should block local submission when actor or rationale are empty."
  };
};

export const createStewardInteractiveUiState = (input: StewardInteractiveEditInput) => ({
  schemaVersion: "sodpub-steward-interactive-ui-state-1.45.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  selectedDictionaryColumn: input.dictionaryColumns[0] ?? null,
  activeTab: input.metadataReady ? "data-dictionary" : "publication-metadata",
  showBlockingOnly: true,
  dirty: false,
  lastSubmissionResult: null
});

export const createStewardInteractiveApiContract = () => ({
  schemaVersion: "sodpub-steward-interactive-api-contract-1.45.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/steward-workbench",
      purpose: "Read current workbench state, edit forms, current drafts, and interactive edit artifacts."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/data-dictionary/update",
      purpose: "Submit a dictionary entry edit from the steward workbench."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/publication-metadata/update",
      purpose: "Submit publication metadata edits from the steward workbench."
    }
  ],
  frontendBehavior: [
    "Pre-fill forms from current drafts.",
    "Require actor and rationale for every submission.",
    "Reload steward workbench after successful submission.",
    "Explain that successful steward edits mark the package stale."
  ]
});
