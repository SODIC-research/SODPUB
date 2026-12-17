import { ChangeSuggestion, DatasetProfile, QualityReport, ValidationResult } from "./types.js";

const round = (value: number) => Number(value.toFixed(3));

export const createPublishabilityAssessment = (input: {
  qualityBefore: QualityReport;
  qualityAfter: QualityReport;
  validationAfter: ValidationResult;
  reviewedSuggestions: ChangeSuggestion[];
}) => {
  const violations = input.validationAfter.issues.filter((issue) => issue.severity === "violation").length;
  const warnings = input.validationAfter.issues.filter((issue) => issue.severity === "warning").length;
  const accepted = input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length;
  const qualityGain = round(input.qualityAfter.overall - input.qualityBefore.overall);
  const score = round(Math.max(0, Math.min(1, input.qualityAfter.overall - violations * 0.12 - warnings * 0.03)));
  const status = score >= 0.8 && violations === 0 ? "publishable" : score >= 0.6 ? "publishable_with_warnings" : "not_ready";
  return {
    generatedAt: new Date().toISOString(),
    status,
    score,
    qualityGain,
    acceptedChanges: accepted,
    remainingViolations: violations,
    remainingWarnings: warnings,
    interpretation: {
      publishable: "The dataset reached the minimum technical and semantic quality level for publication.",
      publishable_with_warnings: "The dataset can be published, but remaining warnings should be reviewed by a data steward.",
      not_ready: "The dataset should not be published without additional correction or manual justification."
    }[status]
  };
};

export const createDcatProfileCompliance = (profile: DatasetProfile, validation: ValidationResult) => {
  const requiredMetadataFields = ["title", "description", "identifier", "publisher", "distribution", "mediaType", "downloadURL"];
  const observedDatasetSignals = {
    hasRows: profile.rowCount > 0,
    hasColumns: profile.columnCount > 0,
    hasStableColumnNames: profile.columns.every((column) => column.normalizedName.length > 0),
    hasInferredDatatypes: profile.columns.every((column) => column.datatype !== "empty")
  };
  return {
    generatedAt: new Date().toISOString(),
    profile: "DCAT/DCAT-AP.de-oriented minimum publication profile",
    requiredMetadataFields,
    observedDatasetSignals,
    validationConformant: validation.csvwConformant && validation.shaclConformant,
    remainingIssues: validation.issues
  };
};

export const createRiskRegister = (suggestions: ChangeSuggestion[]) => {
  const highRisk = suggestions.filter((suggestion) => suggestion.confidence < 0.75 || suggestion.rule.includes("semantic"));
  return {
    generatedAt: new Date().toISOString(),
    riskModel: "SODPUB transformation risk register",
    risks: [
      {
        id: "semantic-drift",
        severity: highRisk.length > 0 ? "medium" : "low",
        description: "Automated changes may alter the intended meaning of values or columns.",
        mitigation: "Require human approval for medium-risk and high-risk rules and persist justifications in the changeset."
      },
      {
        id: "metadata-overclaiming",
        severity: "medium",
        description: "Generated metadata may describe inferred semantics more strongly than the source data supports.",
        mitigation: "Mark inferred fields explicitly and keep the original dataset unchanged in the evidence package."
      },
      {
        id: "rdf-property-graph-loss",
        severity: "low",
        description: "Neo4j exploration graphs may lose RDF-specific semantics if used as the only canonical representation.",
        mitigation: "Keep Turtle and JSON-LD exports as canonical semantic artifacts and use Neo4j only as an exploration layer."
      }
    ],
    highRiskSuggestionCount: highRisk.length
  };
};

export const createAutomationPolicy = () => ({
  generatedAt: new Date().toISOString(),
  policy: "SODPUB safe automation policy",
  classes: [
    { level: "automatic", allowedFor: ["encoding normalization", "trimming whitespace", "metadata serialization"], requiresReview: false },
    { level: "human-review", allowedFor: ["header renaming", "boolean normalization", "datatype coercion"], requiresReview: true },
    { level: "report-only", allowedFor: ["ambiguous semantic mapping", "unit conversion without explicit source unit", "category alignment"], requiresReview: true }
  ]
});

export const createResearchClaimTrace = (input: { qualityBefore: QualityReport; qualityAfter: QualityReport; reviewedSuggestions: ChangeSuggestion[] }) => ({
  generatedAt: new Date().toISOString(),
  claims: [
    {
      claim: "SODPUB improves technical, metadata and provenance quality through a BPMN-orchestrated workflow.",
      evidence: ["validation/quality-before.json", "validation/quality-after.json", "provenance/bpmn-run-log.json", "provenance/prov-o.ttl"],
      measuredDelta: round(input.qualityAfter.overall - input.qualityBefore.overall)
    },
    {
      claim: "SODPUB keeps data transformations auditable by storing accepted and rejected suggestions.",
      evidence: ["provenance/changeset.json", "provenance/human-review-matrix.json", "validation/rule-results.json"],
      acceptedChanges: input.reviewedSuggestions.filter((suggestion) => suggestion.accepted).length,
      rejectedChanges: input.reviewedSuggestions.filter((suggestion) => !suggestion.accepted).length
    }
  ]
});

export const createCitationCff = (version: string) => `cff-version: 1.2.0
message: "If you use SODPUB, please cite it using the metadata from this file."
title: "SODPUB: Semantic Open Data Publishing Framework"
version: "${version}"
authors:
  - family-names: "Hahn"
    given-names: "Florian"
license: MIT
repository-code: "https://github.com/SODIC-research/SODPUB"
keywords:
  - open data
  - BPMN
  - provenance
  - DCAT
  - CSVW
  - SHACL
`;
