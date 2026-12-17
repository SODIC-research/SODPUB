import { ChangeSuggestion, DatasetProfile, PreCheckResult, QualityReport, ValidationResult } from "./types.js";
import { createCkanActionPayload } from './ckanConnector.js';

const round = (value: number) => Math.round(value * 1000) / 1000;
const clamp = (value: number) => Math.max(0, Math.min(1, value));

const hasColumnLike = (profile: DatasetProfile, patterns: RegExp[]) =>
  profile.columns.some((column) => patterns.some((pattern) => pattern.test(column.normalizedName) || pattern.test(column.name)));

export const createInteroperabilityScore = (input: {
  preCheck: PreCheckResult;
  profile: DatasetProfile;
  quality: QualityReport;
  validation: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
}) => {
  const stableIdentifiers = hasColumnLike(input.profile, [/^id$/, /identifier/, /uuid/, /ags/, /schluessel/, /key/]);
  const temporalCoverage = hasColumnLike(input.profile, [/date/, /datum/, /year/, /jahr/, /time/, /zeit/]);
  const spatialCoverage = hasColumnLike(input.profile, [/lat/, /lon/, /lng/, /latitude/, /longitude/, /ags/, /gemeinde/, /kreis/, /plz/]);
  const machineReadableStructure = input.preCheck.malformedRowCount === 0 && input.preCheck.columnCount > 0;
  const semanticReadiness = input.quality.metadata;
  const validationReadiness = input.validation.issues.filter((issue) => issue.severity === "violation").length === 0 ? 1 : 0.4;
  const processEvidence = input.reviewedSuggestions.length > 0 ? 1 : 0.6;
  const score = round(clamp((
    Number(stableIdentifiers) * 0.15 +
    Number(temporalCoverage) * 0.10 +
    Number(spatialCoverage) * 0.10 +
    Number(machineReadableStructure) * 0.20 +
    semanticReadiness * 0.20 +
    validationReadiness * 0.15 +
    processEvidence * 0.10
  )));

  return {
    schemaVersion: "sodpub-interoperability-score-0.7.0",
    generatedAt: new Date().toISOString(),
    score,
    level: score >= 0.85 ? "high" : score >= 0.65 ? "medium" : "low",
    dimensions: {
      stableIdentifiers,
      temporalCoverage,
      spatialCoverage,
      machineReadableStructure,
      semanticReadiness: round(semanticReadiness),
      validationReadiness: round(validationReadiness),
      processEvidence: round(processEvidence)
    },
    interpretation: "The score is a deterministic engineering indicator for the evidence package. It is not a general empirical benchmark unless calibrated in an evaluation study."
  };
};

export const createFairAssessment = (input: {
  profile: DatasetProfile;
  quality: QualityReport;
  validation: ValidationResult;
}) => {
  const identifierColumn = hasColumnLike(input.profile, [/^id$/, /identifier/, /uuid/, /ags/, /key/]);
  const metadataCompleteness = input.quality.metadata;
  const machineReadable = input.validation.csvwConformant && input.validation.shaclConformant;
  const reusable = input.quality.overall >= 0.75 && input.validation.issues.every((issue) => issue.severity !== "violation");
  return {
    schemaVersion: "sodpub-fair-assessment-0.7.0",
    generatedAt: new Date().toISOString(),
    findable: {
      score: round((Number(identifierColumn) + metadataCompleteness) / 2),
      evidence: ["identifier-like columns", "DCAT/CSVW metadata generation"]
    },
    accessible: {
      score: 0.8,
      evidence: ["evidence package contains explicit file paths and download artifacts"]
    },
    interoperable: {
      score: round((Number(machineReadable) + input.quality.consistency + metadataCompleteness) / 3),
      evidence: ["CSVW metadata", "DCAT RDF", "SHACL report"]
    },
    reusable: {
      score: round((Number(reusable) + input.quality.completeness + input.quality.consistency) / 3),
      evidence: ["quality reports before and after", "changeset", "provenance"]
    },
    note: "This FAIR assessment is a transparent scoring helper for SODPUB runs and should be validated against external FAIR maturity models before being used as a formal maturity certification."
  };
};

export { createSemanticMappingSuggestions } from './semanticMapping.js';

export const createReplayPlan = (input: { jobId: string; reviewedSuggestions: ChangeSuggestion[] }) => ({
  schemaVersion: "sodpub-replay-plan-0.7.0",
  generatedAt: new Date().toISOString(),
  jobId: input.jobId,
  deterministicSteps: [
    "parse original CSV",
    "run pre-check",
    "create profile",
    "generate suggestions",
    "apply stored review decisions",
    "write improved CSV",
    "regenerate metadata, validation and provenance artifacts"
  ],
  requiredInputs: [
    "original/dataset.csv",
    "provenance/review-decisions.json",
    "provenance/rule-catalog.json"
  ],
  appliedSuggestionIds: input.reviewedSuggestions.filter((item) => item.accepted).map((item) => item.id),
  rejectedSuggestionIds: input.reviewedSuggestions.filter((item) => !item.accepted).map((item) => item.id)
});

export const createCkanPackagePreview = (input: { jobId: string; title: string; description: string }) => ({
  schemaVersion: "sodpub-ckan-package-preview-2",
  generatedAt: new Date().toISOString(),
  name: createCkanActionPayload(input).packageCreateOrUpdate.name,
  title: input.title,
  notes: input.description,
  resources: [
    {
      name: "Improved CSV",
      format: "CSV",
      mimetype: "text/csv",
      path: "improved/dataset_improved.csv"
    },
    {
      name: "CSVW Metadata",
      format: "JSON",
      mimetype: "application/ld+json",
      path: "metadata/csvw-metadata.json"
    },
    {
      name: "PROV-O Evidence",
      format: "TTL",
      mimetype: "text/turtle",
      path: "provenance/prov-o.ttl"
    }
  ],
  note: "This is a connector preview. It is not automatically published to a live CKAN instance."
});
