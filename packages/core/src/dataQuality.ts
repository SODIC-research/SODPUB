import { ChangeSuggestion, DatasetProfile, PreCheckResult, QualityReport, ValidationResult } from "./types.js";

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

export const createQualityIssueRegister = (input: {
  preCheck: PreCheckResult;
  profile: DatasetProfile;
  quality: QualityReport;
  validation: ValidationResult;
  suggestions: ChangeSuggestion[];
}) => {
  const issues = [];

  if (input.preCheck.malformedRowCount > 0) {
    issues.push({
      id: "dq-technical-malformed-rows",
      severity: "high",
      dimension: "technical",
      affectedScope: "dataset",
      observation: `${input.preCheck.malformedRowCount} malformed rows detected`,
      remediation: "Inspect CSV parser warnings and repair row structure before publication."
    });
  }

  if (input.preCheck.emptyColumnNames.length > 0) {
    issues.push({
      id: "dq-technical-empty-headers",
      severity: "high",
      dimension: "technical",
      affectedScope: "header",
      observation: `${input.preCheck.emptyColumnNames.length} empty column names detected`,
      remediation: "Assign stable and meaningful column names before metadata generation."
    });
  }

  for (const column of input.profile.columns) {
    const missingShare = input.profile.rowCount === 0 ? 0 : column.missingCount / input.profile.rowCount;
    if (missingShare >= 0.5) {
      issues.push({
        id: `dq-completeness-${column.normalizedName}`,
        severity: missingShare >= 0.8 ? "high" : "medium",
        dimension: "completeness",
        affectedScope: `column:${column.name}`,
        observation: `${round(missingShare * 100, 1)}% missing values`,
        remediation: "Verify whether missing values are expected, document them in metadata, or repair the source dataset."
      });
    }

    if (column.datatype === "empty") {
      issues.push({
        id: `dq-empty-column-${column.normalizedName}`,
        severity: "high",
        dimension: "structure",
        affectedScope: `column:${column.name}`,
        observation: "Column contains no non-empty values",
        remediation: "Remove the column or document why it is part of the published schema."
      });
    }

    if (column.name !== column.normalizedName) {
      issues.push({
        id: `dq-header-normalization-${column.normalizedName}`,
        severity: "low",
        dimension: "interoperability",
        affectedScope: `column:${column.name}`,
        observation: `Column header can be normalized to ${column.normalizedName}`,
        remediation: "Apply stable machine-readable header naming if compatible with downstream users."
      });
    }
  }

  if (input.profile.duplicateRowCount > 0) {
    issues.push({
      id: "dq-duplicate-rows",
      severity: input.profile.duplicateRowCount > 10 ? "medium" : "low",
      dimension: "consistency",
      affectedScope: "dataset",
      observation: `${input.profile.duplicateRowCount} duplicate rows detected`,
      remediation: "Verify whether duplicate rows are meaningful observations or publication errors."
    });
  }

  for (const issue of input.validation.issues) {
    issues.push({
      id: `dq-validation-${issues.length + 1}`,
      severity: issue.severity === "violation" ? "high" : issue.severity === "warning" ? "medium" : "low",
      dimension: "validation",
      affectedScope: issue.path ?? "dataset",
      observation: issue.message,
      remediation: "Inspect the corresponding validation report and update data or metadata."
    });
  }

  const acceptedSuggestions = input.suggestions.filter((suggestion) => suggestion.accepted);
  const lowConfidenceAccepted = acceptedSuggestions.filter((suggestion) => suggestion.confidence < 0.8);
  if (lowConfidenceAccepted.length > 0) {
    issues.push({
      id: "dq-review-low-confidence-accepted",
      severity: "medium",
      dimension: "governance",
      affectedScope: "review",
      observation: `${lowConfidenceAccepted.length} low-confidence suggestions were accepted`,
      remediation: "Manually verify low-confidence accepted transformations before publication."
    });
  }

  return {
    schemaVersion: "sodpub-quality-issue-register-1.8.0",
    generatedAt: new Date().toISOString(),
    issueCount: issues.length,
    openIssueCount: issues.length,
    issues
  };
};

export const createColumnQualityMatrix = (profile: DatasetProfile) => ({
  schemaVersion: "sodpub-column-quality-matrix-1.8.0",
  generatedAt: new Date().toISOString(),
  rowCount: profile.rowCount,
  columns: profile.columns.map((column) => {
    const completeness = profile.rowCount === 0 ? 1 : round(1 - column.missingCount / profile.rowCount);
    const uniqueness = column.nonEmptyCount === 0 ? 0 : round(column.distinctCount / column.nonEmptyCount);
    const typeStrength = column.datatype === "empty" ? 0 : column.datatype === "string" ? 0.5 : 1;
    const headerNormalized = column.name === column.normalizedName;
    const score = round((completeness + uniqueness + typeStrength + (headerNormalized ? 1 : 0)) / 4);
    return {
      name: column.name,
      normalizedName: column.normalizedName,
      datatype: column.datatype,
      missingCount: column.missingCount,
      distinctCount: column.distinctCount,
      completeness,
      uniqueness,
      typeStrength,
      headerNormalized,
      score
    };
  })
});

export const createRemediationPlan = (issueRegister: ReturnType<typeof createQualityIssueRegister>) => {
  const priorityRank: Record<string, number> = { high: 1, medium: 2, low: 3 };
  return {
    schemaVersion: "sodpub-remediation-plan-1.8.0",
    generatedAt: new Date().toISOString(),
    plan: issueRegister.issues
      .slice()
      .sort((a, b) => priorityRank[a.severity] - priorityRank[b.severity])
      .map((issue, index) => ({
        order: index + 1,
        issueId: issue.id,
        priority: issue.severity,
        dimension: issue.dimension,
        action: issue.remediation,
        affectedScope: issue.affectedScope
      }))
  };
};

export const createRuleSeverityProfile = (suggestions: ChangeSuggestion[]) => {
  const severityByRule = new Map<string, { proposed: number; accepted: number; rejected: number; averageConfidence: number; severity: string }>();
  for (const suggestion of suggestions) {
    const current = severityByRule.get(suggestion.rule) ?? {
      proposed: 0,
      accepted: 0,
      rejected: 0,
      averageConfidence: 0,
      severity: suggestion.confidence >= 0.95 ? "low" : suggestion.confidence >= 0.8 ? "medium" : "high"
    };
    current.proposed += 1;
    current.accepted += suggestion.accepted ? 1 : 0;
    current.rejected += suggestion.accepted ? 0 : 1;
    current.averageConfidence += suggestion.confidence;
    if (suggestion.confidence < 0.8) current.severity = "high";
    else if (suggestion.confidence < 0.95 && current.severity !== "high") current.severity = "medium";
    severityByRule.set(suggestion.rule, current);
  }

  return {
    schemaVersion: "sodpub-rule-severity-profile-1.8.0",
    generatedAt: new Date().toISOString(),
    rules: Array.from(severityByRule.entries()).map(([rule, values]) => ({
      rule,
      proposed: values.proposed,
      accepted: values.accepted,
      rejected: values.rejected,
      acceptanceRate: values.proposed === 0 ? 0 : round(values.accepted / values.proposed),
      averageConfidence: values.proposed === 0 ? 0 : round(values.averageConfidence / values.proposed),
      severity: values.severity
    }))
  };
};
