import { ChangeSuggestion, DatasetProfile } from "./types.js";

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

const piiNamePatterns = [
  /name/i,
  /email/i,
  /e-mail/i,
  /mail/i,
  /telefon/i,
  /phone/i,
  /adresse/i,
  /address/i,
  /geburts/i,
  /birthday/i,
  /person/i,
  /kennzeichen/i,
  /license_plate/i
];

const sensitiveNamePatterns = [
  /health/i,
  /gesund/i,
  /religion/i,
  /ethnic/i,
  /politic/i,
  /crime/i,
  /straf/i,
  /union/i,
  /sexual/i
];

const inferRiskFromColumn = (name: string) => {
  if (sensitiveNamePatterns.some((pattern) => pattern.test(name))) return "high";
  if (piiNamePatterns.some((pattern) => pattern.test(name))) return "medium";
  return "low";
};

export const createPrivacyRiskAssessment = (profile: DatasetProfile) => {
  const columns = profile.columns.map((column) => {
    const nameRisk = inferRiskFromColumn(`${column.name} ${column.normalizedName}`);
    const uniqueness = column.nonEmptyCount === 0 ? 0 : column.distinctCount / column.nonEmptyCount;
    const uniquenessRisk = uniqueness > 0.95 && profile.rowCount >= 5 ? "medium" : "low";
    const risk = nameRisk === "high"
      ? "high"
      : nameRisk === "medium" || uniquenessRisk === "medium"
        ? "medium"
        : "low";
    return {
      column: column.name,
      normalizedName: column.normalizedName,
      datatype: column.datatype,
      distinctCount: column.distinctCount,
      nonEmptyCount: column.nonEmptyCount,
      uniqueness: round(uniqueness),
      nameRisk,
      uniquenessRisk,
      risk,
      recommendation: risk === "high"
        ? "Block publication until a data steward confirms that no sensitive personal data are exposed."
        : risk === "medium"
          ? "Require manual privacy review before publication."
          : "No immediate privacy indicator detected by name and uniqueness heuristics."
    };
  });

  const highRiskColumns = columns.filter((column) => column.risk === "high").length;
  const mediumRiskColumns = columns.filter((column) => column.risk === "medium").length;

  return {
    schemaVersion: "sodpub-privacy-risk-assessment-1.11.0",
    generatedAt: new Date().toISOString(),
    overallRisk: highRiskColumns > 0 ? "high" : mediumRiskColumns > 0 ? "medium" : "low",
    highRiskColumns,
    mediumRiskColumns,
    lowRiskColumns: columns.length - highRiskColumns - mediumRiskColumns,
    columns,
    interpretation: "This is a conservative heuristic pre-check. It is not a legal assessment and must not replace human privacy review."
  };
};

export const createDisclosureRiskRegister = (profile: DatasetProfile) => {
  const risks = profile.columns
    .map((column) => {
      const uniqueness = column.nonEmptyCount === 0 ? 0 : column.distinctCount / column.nonEmptyCount;
      const risk = inferRiskFromColumn(`${column.name} ${column.normalizedName}`);
      if (risk === "low" && uniqueness <= 0.95) return null;
      return {
        id: `disclosure-${column.normalizedName}`,
        column: column.name,
        riskLevel: risk === "high" ? "high" : uniqueness > 0.95 ? "medium" : risk,
        trigger: risk !== "low" ? "column-name-pattern" : "high-uniqueness",
        observation: risk !== "low"
          ? `Column name matches a privacy or sensitivity pattern.`
          : `Column has high uniqueness and may contribute to re-identification.`,
        recommendedControl: risk === "high"
          ? "Remove, aggregate, anonymize, or document a legal publication basis before release."
          : "Review whether the column can identify individuals when combined with other fields."
      };
    })
    .filter((risk): risk is NonNullable<typeof risk> => Boolean(risk));

  return {
    schemaVersion: "sodpub-disclosure-risk-register-1.11.0",
    generatedAt: new Date().toISOString(),
    riskCount: risks.length,
    risks
  };
};

export const createDataMinimizationChecklist = (profile: DatasetProfile) => ({
  schemaVersion: "sodpub-data-minimization-checklist-1.11.0",
  generatedAt: new Date().toISOString(),
  checklist: profile.columns.map((column) => {
    const privacyRisk = inferRiskFromColumn(`${column.name} ${column.normalizedName}`);
    return {
      column: column.name,
      normalizedName: column.normalizedName,
      privacyRisk,
      requiredQuestion: "Is this column necessary for the stated open-data publication purpose?",
      recommendedAction: privacyRisk === "high"
        ? "Remove or aggregate unless explicitly justified."
        : privacyRisk === "medium"
          ? "Require data steward justification."
          : "Keep if useful for dataset interpretation."
    };
  })
});

export const createAccessControlPolicy = (privacyAssessment: ReturnType<typeof createPrivacyRiskAssessment>) => ({
  schemaVersion: "sodpub-access-control-policy-1.11.0",
  generatedAt: new Date().toISOString(),
  publicationGate: privacyAssessment.overallRisk === "high"
    ? "blocked-until-human-privacy-review"
    : privacyAssessment.overallRisk === "medium"
      ? "human-review-required"
      : "standard-publication-allowed",
  roles: [
    {
      role: "operator",
      allowedActions: ["upload", "inspect-suggestions", "download-own-run"]
    },
    {
      role: "data-steward",
      allowedActions: ["review-transformations", "approve-publication", "document-rationale"]
    },
    {
      role: "privacy-reviewer",
      allowedActions: ["review-privacy-risk", "approve-high-risk-publication", "require-redaction"]
    },
    {
      role: "auditor",
      allowedActions: ["inspect-evidence-package", "verify-checksums", "inspect-provenance"]
    }
  ],
  highRiskRule: "High privacy risk blocks publication until a privacy reviewer records an explicit decision.",
  mediumRiskRule: "Medium privacy risk requires documented data steward review before portal publication."
});

export const createRedactionSuggestionPlan = (profile: DatasetProfile, suggestions: ChangeSuggestion[]) => {
  const riskyColumns = profile.columns
    .filter((column) => inferRiskFromColumn(`${column.name} ${column.normalizedName}`) !== "low")
    .map((column) => column.name);

  return {
    schemaVersion: "sodpub-redaction-suggestion-plan-1.11.0",
    generatedAt: new Date().toISOString(),
    riskyColumns,
    suggestions: riskyColumns.map((column) => ({
      column,
      action: "manual-review",
      suggestedStrategies: ["remove-column", "generalize-values", "aggregate-values", "replace-with-category", "document-legal-basis"],
      reason: "Column name indicates potential personal or sensitive data."
    })),
    interactionWithTransformationRules: suggestions
      .filter((suggestion) => riskyColumns.includes(suggestion.column))
      .map((suggestion) => ({
        suggestionId: suggestion.id,
        column: suggestion.column,
        rule: suggestion.rule,
        note: "Transformation suggestion affects a privacy-relevant column and requires manual privacy-aware review."
      }))
  };
};
