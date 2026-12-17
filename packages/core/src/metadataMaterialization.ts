import { PublicationMetadataDraft } from "./metadataStewardship.js";
import { createDcat, createDcatApDe } from "./metadata.js";
import { normalizeMetadataLanguageOptions } from './metadataLanguages.js';
import { normalizeAdditionalDistributions } from './metadataDistributions.js';

export const createMaterializedDcat = (draft: PublicationMetadataDraft) => createDcat(draft.jobId, draft.title, draft.description, draft);
export const createMaterializedDcatApDe = (draft: PublicationMetadataDraft) => createDcatApDe(draft.jobId, draft.title, draft.description, draft);

export const createMetadataMaterializationPlan = () => ({
  schemaVersion: "sodpub-metadata-materialization-plan-1.33.0",
  generatedAt: new Date().toISOString(),
  source: "metadata-stewardship/publication-metadata-draft.json",
  targets: [
    {
      artifact: "metadata/dcat.ttl",
      format: "text/turtle",
      role: "W3C DCAT metadata materialized from steward-approved publication metadata"
    },
    {
      artifact: "metadata/dcat-ap-de.ttl",
      format: "text/turtle",
      role: "DCAT-AP.de-oriented metadata materialized from steward-approved publication metadata"
    },
    {
      artifact: "metadata-stewardship/materialization-report.json",
      format: "application/json",
      role: "Records source draft, generated targets, and readiness state"
    }
  ],
  rule: "Materialization should run after publication metadata updates and before catalog harvesting or portal publication."
});

export const createMetadataMaterializationReadiness = (draft: PublicationMetadataDraft) => {
  normalizeMetadataLanguageOptions(draft);
  normalizeAdditionalDistributions(draft.additionalDistributions, draft.distributionUrl);
  const missingRequired = [
    ["title", draft.title],
    ["description", draft.description],
    ["publisher", draft.publisher],
    ["license", draft.license],
    ["distributionUrl", draft.distributionUrl]
  ].filter(([, value]) => value === null || value === undefined || String(value).trim().length === 0).map(([field]) => field);

  return {
    schemaVersion: "sodpub-metadata-materialization-readiness-1.33.0",
    generatedAt: new Date().toISOString(),
    readyForMaterialization: missingRequired.length === 0 && draft.reviewed === true,
    reviewed: draft.reviewed,
    missingRequiredFields: missingRequired,
    warning: draft.reviewed ? null : "Publication metadata has not been steward-reviewed."
  };
};

export const createMaterializationReport = (draft: PublicationMetadataDraft, options?: { materialized?: boolean }) => {
  const readiness = createMetadataMaterializationReadiness(draft);
  return {
    schemaVersion: "sodpub-metadata-materialization-report-1.33.0",
    generatedAt: new Date().toISOString(),
    jobId: draft.jobId,
    materialized: options?.materialized === true,
    readyForMaterialization: readiness.readyForMaterialization,
    sourceReviewed: draft.reviewed,
    generatedTargets: options?.materialized ? ["metadata/dcat.ttl", "metadata/dcat-ap-de.ttl"] : [],
    missingRequiredFields: readiness.missingRequiredFields,
    sourceSnapshot: {
      ...normalizeMetadataLanguageOptions(draft),
      title: draft.title,
      publisher: draft.publisher,
      license: draft.license,
      keywords: draft.keywords,
      themes: draft.themes,
      distributionUrl: draft.distributionUrl
    }
  };
};

export const createMetadataSyncStatus = (draft: PublicationMetadataDraft, materialized = false) => ({
  schemaVersion: "sodpub-metadata-sync-status-1.33.0",
  generatedAt: new Date().toISOString(),
  synchronized: materialized && draft.reviewed === true,
  publicationMetadataReviewed: draft.reviewed,
  dcatTarget: "metadata/dcat.ttl",
  dcatApDeTarget: "metadata/dcat-ap-de.ttl",
  recommendedAction: materialized
    ? "Re-run validation and harvesting readiness checks after metadata materialization."
    : "Complete publication metadata review and run the metadata materialization endpoint."
});

export const createMetadataMaterializationApiContract = () => ({
  schemaVersion: "sodpub-metadata-materialization-api-contract-1.33.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/metadata-materialization",
      purpose: "Read metadata materialization plan, readiness, report, sync status, and API contract."
    },
    {
      method: "POST",
      path: "/api/jobs/:jobId/metadata-materialization/run",
      purpose: "Materialize metadata/dcat.ttl and metadata/dcat-ap-de.ttl from the steward-editable publication metadata draft."
    }
  ],
  security: "Materialization requires data-steward or admin role when role enforcement is enabled."
});
