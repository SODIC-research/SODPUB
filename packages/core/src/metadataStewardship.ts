import { metadataLanguageObservation, type MetadataLanguageOptions } from './metadataLanguages.js';
import { normalizeAdditionalDistributions, type MetadataDistributionOptions } from './metadataDistributions.js';

export type PublicationMetadataDraft = MetadataLanguageOptions & MetadataDistributionOptions & {
  schemaVersion: string;
  generatedAt: string;
  jobId: string;
  title: string;
  description: string;
  publisher: string;
  license: string | null;
  keywords: string[];
  themes: string[];
  temporalCoverage: string | null;
  spatialCoverage: string | null;
  landingPage: string | null;
  distributionUrl: string;
  contactPoint: string | null;
  contactEmail?: string | null;
  contactUrl?: string | null;
  contactTelephone?: string | null;
  temporalStart?: string | null;
  temporalEnd?: string | null;
  reviewed: boolean;
  /** Binds publication approvals to the last reviewed column semantics. */
  semanticMappingRevision?: string;
  semanticMappingEvidenceKind?: 'curated' | 'imported-properties-1';
};

export const createPublicationMetadataDraft = (input: { jobId: string; title: string; description: string }) => ({
  schemaVersion: "sodpub-publication-metadata-draft-1.32.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  title: input.title,
  description: input.description,
  publisher: "SODPUB",
  license: null,
  keywords: ["open data", "csv", "sodpub"],
  themes: [],
  temporalCoverage: null,
  spatialCoverage: null,
  landingPage: null,
  distributionUrl: "../improved/dataset_improved.csv",
  contactPoint: null,
  contactEmail: null,
  contactUrl: null,
  contactTelephone: null,
  temporalStart: null,
  temporalEnd: null,
  reviewed: false
});

export const createMetadataStewardshipPlan = () => ({
  schemaVersion: "sodpub-metadata-stewardship-plan-1.32.0",
  generatedAt: new Date().toISOString(),
  workflow: [
    {
      step: "verify-title-description",
      role: "data-steward",
      evidence: "metadata-stewardship/publication-metadata-draft.json"
    },
    {
      step: "complete-license-publisher-contact",
      role: "data-steward",
      evidence: "metadata-stewardship/metadata-completeness-report.json"
    },
    {
      step: "assign-themes-keywords-coverage",
      role: "data-steward",
      evidence: "metadata-stewardship/dcat-field-editor-schema.json"
    },
    {
      step: "approve-harvestable-metadata",
      role: "data-steward",
      evidence: "metadata-stewardship/metadata-approval-state.json"
    }
  ],
  policy: "Harvestable metadata requires steward review and a successful official DCAT validation bound to the current draft and RDF bytes."
});

export const createDcatFieldEditorSchema = () => ({
  schemaVersion: "sodpub-dcat-field-editor-schema-1.32.0",
  generatedAt: new Date().toISOString(),
  fields: [
    { field: "title", required: true, dcatProperty: "dcterms:title", inputType: "text" },
    { field: "description", required: true, dcatProperty: "dcterms:description", inputType: "textarea" },
    { field: 'metadataLanguage', required: false, inputType: 'language-tag', scope: 'Dataset title, description and keywords only; not dataset content language.' },
    { field: 'translations', required: false, inputType: 'language-text-list', dcatProperties: ['dcterms:title', 'dcterms:description', 'dcat:keyword'], maxItems: 12 },
    { field: "publisher", required: true, dcatProperty: "dcterms:publisher", inputType: "text" },
    { field: "license", required: true, dcatProperty: "dcterms:license", inputType: "uri", vocabulary: "http://dcat-ap.de/def/licenses/" },
    { field: "keywords", required: false, dcatProperty: "dcat:keyword", inputType: "list" },
    { field: "themes", required: false, dcatProperty: "dcat:theme", inputType: "list" },
    { field: "temporalCoverage", required: false, dcatProperty: "dcterms:temporal", inputType: "text" },
    { field: "spatialCoverage", required: false, dcatProperty: "dcterms:spatial", inputType: "text" },
    { field: "landingPage", required: false, dcatProperty: "dcat:landingPage", inputType: "url" },
    { field: "distributionUrl", required: true, dcatProperty: "dcat:downloadURL", inputType: "url-or-relative-path" },
    { field: 'additionalDistributions', required: false, dcatProperty: 'dcat:distribution', inputType: 'external-representation-list', maxItems: 5,
      scope: 'Explicit same-dataset, same-license descriptions. No additional data upload or availability/equivalence inference.' },
    { field: "contactPoint", required: false, dcatProperty: "vcard:fn", inputType: "text" },
    { field: "contactEmail", required: false, dcatProperty: "vcard:hasEmail", inputType: "email" },
    { field: "contactUrl", required: false, dcatProperty: "vcard:hasURL", inputType: "url" },
    { field: "contactTelephone", required: false, dcatProperty: "vcard:hasTelephone", inputType: "tel-iri" },
    { field: "temporalStart", required: false, dcatProperty: "dcat:startDate", inputType: "date" },
    { field: "temporalEnd", required: false, dcatProperty: "dcat:endDate", inputType: "date" }
  ]
});

export type MetadataValidationEvidence = { status: string; current: boolean; conforms: boolean };

export const createMetadataCompletenessReport = (draft: PublicationMetadataDraft, validation?: MetadataValidationEvidence) => {
  normalizeAdditionalDistributions(draft.additionalDistributions, draft.distributionUrl);
  const languages = metadataLanguageObservation(draft);
  const required = ["title", "description", "publisher", "license", "distributionUrl"] as const;
  const missing = required.filter((field) => {
    const value = draft[field];
    return value === null || value === undefined || String(value).trim().length === 0;
  });
  const recommended = ["keywords", "themes", "landingPage", "contactPoint"] as const;
  const missingRecommended = recommended.filter((field) => {
    const value = draft[field];
    return Array.isArray(value) ? value.length === 0 : value === null || value === undefined || String(value).trim().length === 0;
  });

  return {
    schemaVersion: "sodpub-metadata-completeness-report-1.32.0",
    generatedAt: new Date().toISOString(),
    requiredFieldCount: required.length,
    completeRequiredFields: required.length - missing.length,
    missingRequiredFields: missing,
    missingRecommendedFields: missingRecommended,
    completeness: Number(((required.length - missing.length) / required.length).toFixed(3)),
    reviewed: draft.reviewed,
    ...(languages ? { languageMetadata: languages } : {}),
    readyForMaterialization: missing.length === 0 && draft.reviewed === true,
    officialValidationStatus: validation?.status ?? "not-run",
    readyForHarvesting: missing.length === 0 && draft.reviewed === true && validation?.status === "completed" && validation.current === true && validation.conforms === true
  };
};

export const createMetadataApprovalState = (draft: PublicationMetadataDraft, validation?: MetadataValidationEvidence) => {
  const report = createMetadataCompletenessReport(draft, validation);
  return {
    schemaVersion: "sodpub-metadata-approval-state-1.32.0",
    generatedAt: new Date().toISOString(),
    state: report.readyForHarvesting ? "approved-for-harvesting" : report.readyForMaterialization ? "official-dcat-validation-required" : "metadata-steward-review-required",
    readyForHarvesting: report.readyForHarvesting,
    blockingFields: report.missingRequiredFields,
    officialValidationStatus: report.officialValidationStatus,
    requiredRole: "data-steward"
  };
};

export const createMetadataChangeTemplate = () => ({
  schemaVersion: "sodpub-metadata-change-template-1.32.0",
  generatedAt: new Date().toISOString(),
  fields: {
    title: "string",
    description: "string",
    metadataLanguage: 'string|null (optional; language tag of primary dataset texts)',
    translations: 'optional {language:string,title?:string,description?:string,keywords?:string[]}[]; use [] to clear',
    publisher: "string",
    license: "string|null",
    keywords: "string[]",
    themes: "string[]",
    temporalCoverage: "string|null",
    spatialCoverage: "string|null",
    landingPage: "string|null",
    distributionUrl: "string",
    contactPoint: "string|null",
    contactEmail: "string|null",
    contactUrl: "string|null",
    contactTelephone: "string|null",
    temporalStart: "string|null",
    temporalEnd: "string|null",
    reviewed: "boolean",
    actor: "string",
    rationale: "string"
  },
  rule: "Every publication metadata update should preserve actor and rationale."
});

export const createMetadataChangeLog = () => ({
  schemaVersion: "sodpub-metadata-change-log-1.32.0",
  generatedAt: new Date().toISOString(),
  changes: []
});

export const createMetadataApiContract = () => ({
  schemaVersion: "sodpub-metadata-api-contract-1.32.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/publication-metadata",
      purpose: "Read publication metadata draft, stewardship plan, completeness report, approval state, editor schema, and change log."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/publication-metadata/update",
      purpose: "Update publication metadata fields and recompute completeness and approval state."
    }
  ],
  security: "Publication metadata updates require a data-steward or admin role when role enforcement is enabled."
});
