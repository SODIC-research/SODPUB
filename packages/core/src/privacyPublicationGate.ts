import { ParsedCsv } from "./csv.js";
import { DatasetProfile } from "./types.js";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;
const phonePattern = /(?:\+?\d[\d\s()./-]{6,}\d)/;
const ibanPattern = /\b[A-Z]{2}\d{2}[A-Z0-9]{10,30}\b/i;
const germanPostalPattern = /\b\d{5}\b/;
const datePattern = /\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b/;
const licensePlatePattern = /\b[A-ZÄÖÜ]{1,3}[-\s]?[A-Z]{1,2}[-\s]?\d{1,4}\b/i;

const sensitiveColumnPatterns = [
  { id: "health", pattern: /health|gesund|diagnose|krank|pflege|medizin/i, severity: "high" },
  { id: "religion", pattern: /religion|konfession/i, severity: "high" },
  { id: "political", pattern: /partei|politic|wahl|voting/i, severity: "high" },
  { id: "criminal", pattern: /crime|criminal|straf|delikt|polizei/i, severity: "high" },
  { id: "precise-address", pattern: /adresse|address|street|straße|strasse|hausnummer/i, severity: "high" },
  { id: "personal-name", pattern: /name|vorname|nachname|person/i, severity: "medium" },
  { id: "contact", pattern: /email|e-mail|mail|telefon|phone|mobile/i, severity: "medium" },
  { id: "birth", pattern: /geburt|birth|birthday|dob/i, severity: "medium" },
  { id: "identifier", pattern: /id|identifier|kennzeichen|license_plate|kundennummer|personalnummer/i, severity: "medium" }
] as const;

const valueDetectors = [
  { id: "email-value", pattern: emailPattern, category: "direct-identifier", severity: "high" },
  { id: "phone-value", pattern: phonePattern, category: "direct-identifier", severity: "medium" },
  { id: "iban-value", pattern: ibanPattern, category: "financial-identifier", severity: "high" },
  { id: "postal-code-value", pattern: germanPostalPattern, category: "quasi-identifier", severity: "medium" },
  { id: "date-value", pattern: datePattern, category: "quasi-identifier", severity: "medium" },
  { id: "license-plate-value", pattern: licensePlatePattern, category: "direct-identifier", severity: "high" }
] as const;

const riskRank = { low: 0, medium: 1, high: 2 } as const;

const maxRisk = (values: Array<"low" | "medium" | "high">) => values.reduce((current, value) => riskRank[value] > riskRank[current] ? value : current, "low" as "low" | "medium" | "high");

const round = (value: number, digits = 3) => Number(value.toFixed(digits));

const sampleValues = (parsed: ParsedCsv, column: string, limit = 50) => parsed.records.map((record) => record[column] ?? "").filter(Boolean).slice(0, limit);

export const createPersonalDataPatternReport = (parsed: ParsedCsv, profile: DatasetProfile) => {
  const columns = profile.columns.map((column) => {
    const values = sampleValues(parsed, column.name);
    const nameMatches = sensitiveColumnPatterns
      .filter((candidate) => candidate.pattern.test(`${column.name} ${column.normalizedName}`))
      .map((candidate) => ({ id: candidate.id, severity: candidate.severity, source: "column-name" }));

    const valueMatches = valueDetectors.map((detector) => {
      const matches = values.filter((value) => detector.pattern.test(value));
      return {
        id: detector.id,
        category: detector.category,
        severity: detector.severity,
        source: "sample-value",
        matchCount: matches.length,
        sampleSize: values.length
      };
    }).filter((detector) => detector.matchCount > 0);

    const risk = maxRisk([...nameMatches.map((match) => match.severity), ...valueMatches.map((match) => match.severity)] as Array<"low" | "medium" | "high">);

    return {
      column: column.name,
      datatype: column.datatype,
      sampleSize: values.length,
      nameMatches,
      valueMatches,
      risk,
      action: risk === "high"
        ? "block-until-privacy-review"
        : risk === "medium"
          ? "require-steward-privacy-review"
          : "no-pattern-based-personal-data-indicator"
    };
  });

  const highRiskColumns = columns.filter((column) => column.risk === "high").map((column) => column.column);
  const mediumRiskColumns = columns.filter((column) => column.risk === "medium").map((column) => column.column);

  return {
    schemaVersion: "sodpub-personal-data-pattern-report-1.52.0",
    generatedAt: new Date().toISOString(),
    scannedRows: parsed.records.length,
    scannedColumns: profile.columns.length,
    highRiskColumns,
    mediumRiskColumns,
    columns,
    limitation: "Pattern scanning is conservative and incomplete. It does not replace legal, organizational, or domain-specific privacy review."
  };
};

export const createQuasiIdentifierRiskScore = (profile: DatasetProfile) => {
  const columns = profile.columns.map((column) => {
    const uniqueness = column.nonEmptyCount === 0 ? 0 : column.distinctCount / column.nonEmptyCount;
    const quasiIdentifierHint = /date|datum|zeit|age|alter|plz|zip|ort|city|gemeinde|lat|lon|geo|gender|geschlecht/i.test(`${column.name} ${column.normalizedName}`);
    const score = round((uniqueness * 0.7) + (quasiIdentifierHint ? 0.3 : 0));
    const risk = score >= 0.85 ? "high" : score >= 0.6 ? "medium" : "low";
    return {
      column: column.name,
      datatype: column.datatype,
      distinctCount: column.distinctCount,
      nonEmptyCount: column.nonEmptyCount,
      uniqueness: round(uniqueness),
      quasiIdentifierHint,
      score,
      risk
    };
  });

  const highRiskColumns = columns.filter((column) => column.risk === "high").map((column) => column.column);
  const mediumRiskColumns = columns.filter((column) => column.risk === "medium").map((column) => column.column);
  const overallScore = round(columns.length === 0 ? 0 : columns.reduce((sum, column) => sum + column.score, 0) / columns.length);

  return {
    schemaVersion: "sodpub-quasi-identifier-risk-score-1.52.0",
    generatedAt: new Date().toISOString(),
    overallScore,
    overallRisk: highRiskColumns.length > 0 ? "high" : mediumRiskColumns.length > 0 ? "medium" : "low",
    highRiskColumns,
    mediumRiskColumns,
    columns,
    interpretation: "High uniqueness and quasi-identifier hints can indicate re-identification risk, especially in combination."
  };
};

export const createSensitiveColumnEvidence = (profile: DatasetProfile) => {
  const evidence = profile.columns.flatMap((column) => sensitiveColumnPatterns
    .filter((candidate) => candidate.pattern.test(`${column.name} ${column.normalizedName}`))
    .map((candidate) => ({
      column: column.name,
      normalizedName: column.normalizedName,
      indicator: candidate.id,
      severity: candidate.severity,
      evidenceType: "column-name-pattern",
      recommendation: candidate.severity === "high"
        ? "Block publication until a privacy reviewer records an explicit decision."
        : "Require documented steward review before publication."
    })));

  return {
    schemaVersion: "sodpub-sensitive-column-evidence-1.52.0",
    generatedAt: new Date().toISOString(),
    evidenceCount: evidence.length,
    evidence
  };
};

export const createPublicationPrivacyGate = (
  personalDataPatternReport: ReturnType<typeof createPersonalDataPatternReport>,
  quasiIdentifierRiskScore: ReturnType<typeof createQuasiIdentifierRiskScore>
) => {
  const blockingReasons = [
    ...personalDataPatternReport.highRiskColumns.map((column) => `high-risk personal data indicator in ${column}`),
    ...quasiIdentifierRiskScore.highRiskColumns.map((column) => `high quasi-identifier risk in ${column}`)
  ];
  const warningReasons = [
    ...personalDataPatternReport.mediumRiskColumns.map((column) => `medium-risk personal data indicator in ${column}`),
    ...quasiIdentifierRiskScore.mediumRiskColumns.map((column) => `medium quasi-identifier risk in ${column}`)
  ];

  return {
    schemaVersion: "sodpub-publication-privacy-gate-1.52.0",
    generatedAt: new Date().toISOString(),
    state: blockingReasons.length > 0 ? "blocked" : warningReasons.length > 0 ? "review-required" : "passed",
    mayPublishAutomatically: blockingReasons.length === 0 && warningReasons.length === 0,
    blockingReasons,
    warningReasons,
    requiredRole: blockingReasons.length > 0 ? "privacy-reviewer" : warningReasons.length > 0 ? "data-steward" : null,
    requiredEvidenceBeforeRelease: blockingReasons.length > 0 || warningReasons.length > 0
      ? ["privacy/redaction-decision-template.json", "privacy/privacy-review-workflow.json"]
      : []
  };
};

export const createPrivacyReviewWorkflow = () => ({
  schemaVersion: "sodpub-privacy-review-workflow-1.52.0",
  generatedAt: new Date().toISOString(),
  states: [
    { state: "not-required", description: "No personal-data or quasi-identifier indicator detected." },
    { state: "steward-review-required", description: "Medium-risk indicators require data steward review." },
    { state: "privacy-reviewer-required", description: "High-risk indicators require privacy reviewer decision." },
    { state: "redaction-required", description: "Dataset cannot be released until risky data are removed or generalized." },
    { state: "approved-with-rationale", description: "Reviewer approved publication with documented legal and organizational rationale." }
  ],
  requiredDecisionFields: ["actor", "role", "decision", "rationale", "timestamp", "affectedColumns"],
  rule: "Publication connectors and release freeze should treat a blocked privacy gate as a release blocker."
});

export const createRedactionDecisionTemplate = (
  personalDataPatternReport: ReturnType<typeof createPersonalDataPatternReport>,
  quasiIdentifierRiskScore: ReturnType<typeof createQuasiIdentifierRiskScore>
) => {
  const affectedColumns = Array.from(new Set([
    ...personalDataPatternReport.highRiskColumns,
    ...personalDataPatternReport.mediumRiskColumns,
    ...quasiIdentifierRiskScore.highRiskColumns,
    ...quasiIdentifierRiskScore.mediumRiskColumns
  ]));

  return {
    schemaVersion: "sodpub-redaction-decision-template-1.52.0",
    generatedAt: new Date().toISOString(),
    affectedColumns,
    decisions: affectedColumns.map((column) => ({
      column,
      decision: "open",
      allowedValues: ["remove-column", "generalize-values", "aggregate-values", "keep-with-rationale", "block-publication"],
      actor: null,
      role: null,
      rationale: null
    }))
  };
};

export const createDataProtectionImpactNote = (
  gate: ReturnType<typeof createPublicationPrivacyGate>
) => ({
  schemaVersion: "sodpub-data-protection-impact-note-1.52.0",
  generatedAt: new Date().toISOString(),
  required: gate.state === "blocked",
  summary: gate.state === "blocked"
    ? "High-risk indicators were detected. A documented privacy review is required before publication."
    : gate.state === "review-required"
      ? "Medium-risk indicators were detected. Steward review is required before publication."
      : "No privacy indicator requiring additional review was detected by the automated screening.",
  nonLegalDisclaimer: "This note is a technical screening artifact and not legal advice.",
  linkedArtifacts: [
    "privacy/personal-data-pattern-report.json",
    "privacy/quasi-identifier-risk-score.json",
    "privacy/publication-privacy-gate.json"
  ]
});

export const createPrivacyAuditApiContract = () => ({
  schemaVersion: "sodpub-privacy-audit-api-contract-1.52.0",
  generatedAt: new Date().toISOString(),
  endpoints: [
    {
      method: "GET",
      path: "/api/jobs/:jobId/privacy",
      purpose: "Read personal-data pattern report, quasi-identifier score, sensitive-column evidence, publication privacy gate, review workflow, redaction decision template, impact note, and API contract."
    }
  ],
  rule: "Privacy screening artifacts are technical evidence. Human privacy review must be recorded before high-risk publication."
});
