import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type GenericObject = Record<string, unknown>;
type Row = Record<string, string>;

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const readText = async (filePath: string): Promise<string | null> => {
  try {
    return await readFile(filePath, "utf-8");
  } catch {
    return null;
  }
};

const parseCsvHeader = (text: string | null) => {
  if (!text) return [];
  const firstLine = text.split(/\r?\n/).find((line) => line.trim().length > 0);
  if (!firstLine) return [];
  const values: string[] = [];
  let current = "";
  let quoted = false;
  for (let index = 0; index < firstLine.length; index += 1) {
    const char = firstLine[index];
    const next = firstLine[index + 1];
    if (char === '"' && quoted && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      values.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  values.push(current);
  return values.map((value) => value.trim());
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const textAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return "";
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
};

const boolAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return false;
  return (obj as Record<string, unknown>)[key] === true;
};

const numberAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return null;
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};

const fileStatus = async (filePath: string) => {
  const text = await readText(filePath);
  return {
    path: filePath,
    exists: text !== null,
    sizeBytes: text ? Buffer.byteLength(text, "utf-8") : 0,
    columns: filePath.endsWith(".csv") ? parseCsvHeader(text) : []
  };
};

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-data-publication-package"));

  const reportingPath = path.join(dataDir, "pilot-empirical-results-reporting-package", "pilot-empirical-results-reporting-package.json");
  const reportingDecisionPath = path.join(dataDir, "pilot-empirical-results-reporting-package", "pilot-empirical-results-reporting-package-decision.json");
  const measurementDataPath = path.join(dataDir, "pilot-empirical-results-input", "pilot-measurement-data.csv");
  const kpiSummaryPath = path.join(dataDir, "pilot-empirical-results-computation-package", "pilot-empirical-condition-kpi-summary.csv");
  const reportDraftPath = path.join(dataDir, "pilot-empirical-results-reporting-package", "pilot-empirical-results-report-draft.md");
  const claimsGuardPath = path.join(dataDir, "pilot-empirical-results-reporting-package", "pilot-empirical-claims-guard.csv");

  const reportingPackage = await readJson<GenericObject>(reportingPath);
  const reportingDecision = await readJson<GenericObject>(reportingDecisionPath);
  const reportingReady = textAt(reportingDecision, "decision") === "pilot-empirical-results-reporting-package-ready" && boolAt(reportingDecision, "readyForResultsReporting");

  const files = [
    await fileStatus(measurementDataPath),
    await fileStatus(kpiSummaryPath),
    await fileStatus(reportDraftPath),
    await fileStatus(claimsGuardPath)
  ];

  const measurementFields = files.find((file) => file.path === measurementDataPath)?.columns ?? [];
  const observedRows = numberAt(reportingDecision, "observedRows") ?? 0;
  const conditionsObserved = numberAt(reportingDecision, "conditionsObserved") ?? 0;

  const codebook = measurementFields.map((field) => ({
    field,
    description: ({
      runId: "Unique run identifier.",
      organizationId: "Pseudonymous organization identifier.",
      conditionId: "Publishing condition identifier.",
      datasetClass: "Dataset class used for stratified interpretation.",
      requiredStepsTotal: "Number of required publishing steps in the run.",
      requiredStepsSkipped: "Number of required steps skipped in the run.",
      evidenceArtifactsExpected: "Expected number of evidence artifacts.",
      evidenceArtifactsProduced: "Produced number of evidence artifacts.",
      qualityChecksTotal: "Number of expected quality checks.",
      qualityChecksPassed: "Number of passed quality checks.",
      qualityChecksFailed: "Number of failed quality checks.",
      exceptionsRecorded: "Number of documented exceptions.",
      metadataComplianceStatus: "Final metadata compliance status.",
      taskDurationMinutes: "Task duration in minutes.",
      manualCorrections: "Number of manual corrections.",
      transparencyRating1to7: "Participant transparency rating from 1 to 7.",
      controllabilityRating1to7: "Participant controllability rating from 1 to 7.",
      workloadRating1to7: "Participant workload rating from 1 to 7.",
      notes: "Optional qualitative notes."
    } as Record<string, string>)[field] ?? "Study-specific field."
  }));

  const anonymizationChecklist = [
    { id: "ANON-001", item: "Organization names are replaced by pseudonymous organization IDs.", status: measurementFields.includes("organizationId") ? "needs-manual-verification" : "blocked" },
    { id: "ANON-002", item: "Participant names and direct contact details are absent from the public measurement data.", status: "needs-manual-verification" },
    { id: "ANON-003", item: "Free-text notes are reviewed for indirect identifiers before publication.", status: measurementFields.includes("notes") ? "needs-manual-verification" : "ready" },
    { id: "ANON-004", item: "Small-cell disclosure risk is reviewed for organization-by-condition subsets.", status: conditionsObserved >= 2 ? "needs-manual-verification" : "blocked" },
    { id: "ANON-005", item: "Data protection and consent scope are checked against the intended repository release.", status: "needs-manual-verification" },
    { id: "ANON-006", item: "Only aggregated KPI summaries are used when raw measurement rows cannot be shared.", status: "ready" }
  ];

  const publicationManifest = files.map((file) => ({
    artifact: path.relative(dataDir, file.path),
    exists: file.exists,
    sizeBytes: file.sizeBytes,
    category: file.path.endsWith(".csv") ? "data" : "documentation",
    publishRecommendation: file.path === measurementDataPath ? "publish only after anonymization and consent check" : "publish with result package",
    columnCount: file.columns.length
  }));

  const licenseRecommendation = {
    schemaVersion: "sodpub-pilot-empirical-data-license-recommendation-1.118.0",
    preferredLicense: "CC-BY-4.0 for documentation and aggregated result tables when permitted",
    rawDataCaution: "Raw run-level measurement data may require restriction, pseudonymization, aggregation, or non-public access depending on consent and local data protection review.",
    citationAdvice: "Cite the software release, the empirical data package, and the associated paper or dissertation chapter together."
  };

  const reproducibilityInstructions = [
    "Run npm install.",
    "Run npm run build.",
    "Place filled measurement data at data/pilot-empirical-results-input/pilot-measurement-data.csv.",
    "Run npm run research -- pilot:empirical-results-ready.",
    "Run npm run research -- pilot:empirical-reporting-ready.",
    "Run npm run research -- pilot:empirical-data-publication-package.",
    "Review anonymization checklist before public release.",
    "Publish measurement data only when consent, ethics, and data protection checks allow it."
  ];

  const publicationChecklist = [
    { id: "PUBDATA-001", item: "Results reporting package is ready.", status: reportingReady ? "ready" : "blocked" },
    { id: "PUBDATA-002", item: "Measurement data file exists.", status: files.find((file) => file.path === measurementDataPath)?.exists ? "ready" : "blocked" },
    { id: "PUBDATA-003", item: "KPI summary exists.", status: files.find((file) => file.path === kpiSummaryPath)?.exists ? "ready" : "blocked" },
    { id: "PUBDATA-004", item: "Report draft exists.", status: files.find((file) => file.path === reportDraftPath)?.exists ? "ready" : "blocked" },
    { id: "PUBDATA-005", item: "Codebook is generated.", status: codebook.length > 0 ? "ready" : "blocked" },
    { id: "PUBDATA-006", item: "Publication manifest is generated.", status: publicationManifest.length >= 4 ? "ready" : "blocked" },
    { id: "PUBDATA-007", item: "Anonymization requires manual verification before public release.", status: "needs-manual-work" },
    { id: "PUBDATA-008", item: "Consent, ethics, and local data protection review remain manual requirements.", status: "needs-manual-work" }
  ];

  const blockedItems = publicationChecklist.filter((item) => item.status === "blocked");
  const readyForDataPublicationPreparation = reportingReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-data-publication-package-1.118.0",
    generatedAt: new Date().toISOString(),
    readyForDataPublicationPreparation,
    sourceResultsReportingPackage: reportingPath,
    sourceResultsReportingDecision: reportingDecisionPath,
    observedRows,
    conditionsObserved,
    reportingSummary: {
      resultRows: numberAt(reportingDecision, "resultRows"),
      narrativeSections: numberAt(reportingDecision, "narrativeSections"),
      forbiddenClaims: numberAt(reportingDecision, "forbiddenClaims")
    },
    publicationManifest,
    codebook,
    anonymizationChecklist,
    licenseRecommendation,
    reproducibilityInstructions,
    publicationChecklist,
    sourceClaimsGuard: typeof reportingPackage?.claimsGuard === "object" ? reportingPackage.claimsGuard : null,
    recommendedNextStep: readyForDataPublicationPreparation
      ? "verify anonymization, consent, and data protection requirements before publishing the empirical data package"
      : "complete reporting outputs and required data files before data publication preparation"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-data-publication-package-decision-1.118.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForDataPublicationPreparation ? "pilot-empirical-data-publication-package-ready" : "pilot-empirical-data-publication-package-blocked",
    readyForDataPublicationPreparation,
    observedRows,
    conditionsObserved,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: publicationChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    manifestItems: publicationManifest.length,
    codebookFields: codebook.length,
    anonymizationChecks: anonymizationChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const codebookMd = [
    "# SODPUB Pilot Empirical Data Codebook",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Fields",
    "",
    ...codebook.map((field) => `- **${field.field}**: ${field.description}`),
    "",
    "## Raw data caution",
    "",
    licenseRecommendation.rawDataCaution,
    ""
  ].join("\n");

  const replicationReadme = [
    "# SODPUB Pilot Empirical Replication README",
    "",
    "## Reproduction steps",
    "",
    ...reproducibilityInstructions.map((item, index) => `${index + 1}. ${item}`),
    "",
    "## Publication caution",
    "",
    "Public release of raw run-level measurement data requires manual anonymization, consent, ethics, and data protection verification.",
    ""
  ].join("\n");

  const manifestRows = [
    ["artifact", "exists", "sizeBytes", "category", "publishRecommendation", "columnCount"],
    ...publicationManifest.map((item) => [item.artifact, String(item.exists), String(item.sizeBytes), item.category, item.publishRecommendation, String(item.columnCount)])
  ];

  const anonymizationRows = [
    ["id", "item", "status"],
    ...anonymizationChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-data-publication-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-data-publication-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-data-codebook.md"), codebookMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-replication-readme.md"), replicationReadme, "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-publication-manifest.csv"), manifestRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-anonymization-checklist.csv"), anonymizationRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForDataPublicationPreparation) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
