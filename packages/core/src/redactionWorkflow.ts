import { ParsedCsv } from "./csv.js";

export type PublicationPrivacyGateLike = {
  state: "passed" | "review-required" | "blocked" | string;
  blockingReasons?: string[];
  warningReasons?: string[];
};

export type RedactionDecisionTemplateLike = {
  affectedColumns?: string[];
};

const maskValue = (value: string, strategy: string) => {
  if (!value) return "";
  if (strategy === "remove-value") return "";
  if (strategy === "coarsen-date") return value.replace(/\b(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})\b/g, "$3");
  if (strategy === "generalize-postal-code") return value.replace(/\b(\d{2})\d{3}\b/g, "$1***");
  if (value.length <= 4) return "***";
  return `${value.slice(0, 2)}***${value.slice(-1)}`;
};

const inferStrategy = (column: string) => {
  if (/date|datum|birth|geburt/i.test(column)) return "coarsen-date";
  if (/plz|zip|postal/i.test(column)) return "generalize-postal-code";
  if (/health|gesund|diagnose|email|mail|iban|phone|telefon|address|adresse|name|kennzeichen/i.test(column)) return "remove-value";
  return "mask-value";
};

export const createRedactionRuleCatalog = () => ({
  schemaVersion: "sodpub-redaction-rule-catalog-1.53.0",
  generatedAt: new Date().toISOString(),
  rules: [
    {
      id: "remove-value",
      description: "Replace sensitive cell values with empty strings while preserving the column for schema compatibility.",
      reversible: false,
      defaultFor: ["email", "phone", "iban", "health", "address", "name"]
    },
    {
      id: "mask-value",
      description: "Keep only minimal edge characters and replace the middle with asterisks.",
      reversible: false,
      defaultFor: ["generic identifiers"]
    },
    {
      id: "coarsen-date",
      description: "Reduce date-like values to their year component where the simple pattern matches.",
      reversible: false,
      defaultFor: ["birth date", "event date"]
    },
    {
      id: "generalize-postal-code",
      description: "Reduce postal-code-like values to the first two digits.",
      reversible: false,
      defaultFor: ["postal code", "ZIP code"]
    }
  ],
  rule: "Redaction transformations must be irreversible in the evidence package."
});

export const createRedactionExecutionPlan = (
  parsed: ParsedCsv,
  gate: PublicationPrivacyGateLike,
  template: RedactionDecisionTemplateLike
) => {
  const affectedColumns = Array.from(new Set(template.affectedColumns ?? []));
  const operations = affectedColumns
    .filter((column) => parsed.header.includes(column))
    .map((column) => ({
      column,
      strategy: inferStrategy(column),
      reason: gate.state === "blocked" ? "privacy-gate-blocking-column" : "privacy-gate-warning-column",
      preserveColumn: true
    }));

  return {
    schemaVersion: "sodpub-redaction-execution-plan-1.53.0",
    generatedAt: new Date().toISOString(),
    source: "improved/dataset_improved.csv",
    target: "redacted/dataset_redacted.csv",
    gateState: gate.state,
    executable: operations.length > 0,
    operations,
    nonExecutableReason: operations.length === 0 ? "No affected columns are present in the dataset header." : null
  };
};

export const createRedactedRecords = (parsed: ParsedCsv, plan: ReturnType<typeof createRedactionExecutionPlan>) => {
  const operationByColumn = new Map(plan.operations.map((operation) => [operation.column, operation]));
  return parsed.records.map((record) => {
    const next: Record<string, string> = {};
    for (const column of parsed.header) {
      const operation = operationByColumn.get(column);
      next[column] = operation ? maskValue(record[column] ?? "", operation.strategy) : record[column] ?? "";
    }
    return next;
  });
};

export const createRedactedDatasetPreview = (parsed: ParsedCsv, plan: ReturnType<typeof createRedactionExecutionPlan>) => {
  const redacted = createRedactedRecords(parsed, plan);
  return {
    schemaVersion: "sodpub-redacted-dataset-preview-1.53.0",
    generatedAt: new Date().toISOString(),
    rowCount: parsed.records.length,
    columnCount: parsed.header.length,
    redactedColumnCount: plan.operations.length,
    redactedColumns: plan.operations.map((operation) => operation.column),
    sample: redacted.slice(0, 10)
  };
};

export const createRedactionImpactSummary = (parsed: ParsedCsv, plan: ReturnType<typeof createRedactionExecutionPlan>) => {
  const affectedCells = plan.operations.reduce((sum, operation) => {
    return sum + parsed.records.filter((record) => (record[operation.column] ?? "") !== "").length;
  }, 0);

  return {
    schemaVersion: "sodpub-redaction-impact-summary-1.53.0",
    generatedAt: new Date().toISOString(),
    affectedColumns: plan.operations.length,
    affectedCells,
    totalCells: parsed.records.length * parsed.header.length,
    target: "redacted/dataset_redacted.csv",
    interpretation: "Affected cells are non-empty values in columns selected by the privacy redaction plan."
  };
};

export const createReleaseSafeColumnSet = (parsed: ParsedCsv, plan: ReturnType<typeof createRedactionExecutionPlan>) => ({
  schemaVersion: "sodpub-release-safe-column-set-1.53.0",
  generatedAt: new Date().toISOString(),
  columns: parsed.header.map((column) => ({
    column,
    releaseMode: plan.operations.some((operation) => operation.column === column) ? "redacted" : "unchanged",
    includedInRedactedDataset: true
  })),
  note: "Columns are preserved for schema compatibility. Sensitive values are removed, masked, or generalized."
});

export const createAnonymizationPolicy = () => ({
  schemaVersion: "sodpub-anonymization-policy-1.53.0",
  generatedAt: new Date().toISOString(),
  policy: [
    "Prefer removal over masking for direct identifiers.",
    "Prefer generalization for date and location quasi-identifiers.",
    "Never publish raw high-risk values in redaction previews.",
    "Treat automatic redaction as a technical safeguard, not as proof of legal anonymization.",
    "Require human review before using a redacted dataset as open data when the privacy gate was blocked."
  ],
  disclaimer: "This policy supports technical risk reduction but does not certify GDPR anonymization."
});

export const createRedactionWorkflowState = (gate: PublicationPrivacyGateLike, plan: ReturnType<typeof createRedactionExecutionPlan>) => ({
  schemaVersion: "sodpub-redaction-workflow-state-1.53.0",
  generatedAt: new Date().toISOString(),
  state: gate.state === "passed" ? "not-required" : plan.executable ? "redaction-prepared" : "manual-review-required",
  gateState: gate.state,
  redactionPrepared: plan.executable,
  nextAction: gate.state === "passed"
    ? "No redaction action required by automatic screening."
    : plan.executable
      ? "Review redacted/dataset_redacted.csv and record a privacy decision before release."
      : "Record a manual privacy decision before release."
});

export const createRedactionApiContract = () => ({
  schemaVersion: "sodpub-redaction-api-contract-1.53.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/redaction",
      purpose: "Read redaction rule catalog, execution plan, redacted dataset preview, impact summary, release-safe column set, anonymization policy, workflow state, and API contract."
    }
  ]
});
