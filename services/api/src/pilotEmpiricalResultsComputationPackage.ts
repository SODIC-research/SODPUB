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

const textAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return "";
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
};

const numberAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return null;
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};

const parseCsv = (text: string): Row[] => {
  const lines = text.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];
  const parseLine = (line: string) => {
    const values: string[] = [];
    let current = "";
    let quoted = false;
    for (let index = 0; index < line.length; index += 1) {
      const char = line[index];
      const next = line[index + 1];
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
    return values;
  };
  const header = parseLine(lines[0]).map((value) => value.trim());
  return lines.slice(1).map((line) => {
    const values = parseLine(line);
    return Object.fromEntries(header.map((key, index) => [key, values[index] ?? ""]));
  });
};

const toNumber = (value: string) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const median = (values: number[]) => {
  const clean = values.filter((value) => Number.isFinite(value)).sort((a, b) => a - b);
  if (clean.length === 0) return null;
  const mid = Math.floor(clean.length / 2);
  return clean.length % 2 === 0 ? (clean[mid - 1] + clean[mid]) / 2 : clean[mid];
};

const ratio = (numerator: string, denominator: string) => {
  const n = toNumber(numerator);
  const d = toNumber(denominator);
  if (n === null || d === null || d === 0) return null;
  return n / d;
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-results-computation-package"));
  const measurementDataPath = path.resolve(process.argv[4] ?? path.join(dataDir, "pilot-empirical-results-input", "pilot-measurement-data.csv"));
  const analysisPath = path.join(dataDir, "pilot-empirical-analysis-package", "pilot-empirical-analysis-package.json");
  const analysisDecisionPath = path.join(dataDir, "pilot-empirical-analysis-package", "pilot-empirical-analysis-package-decision.json");

  const analysisPackage = await readJson<GenericObject>(analysisPath);
  const analysisDecision = await readJson<GenericObject>(analysisDecisionPath);
  const analysisReady = textAt(analysisDecision, "decision") === "pilot-empirical-analysis-package-ready";
  const measurementText = await readText(measurementDataPath);
  const rows = measurementText ? parseCsv(measurementText) : [];

  const requiredFields = [
    "runId",
    "conditionId",
    "requiredStepsTotal",
    "requiredStepsSkipped",
    "evidenceArtifactsExpected",
    "evidenceArtifactsProduced",
    "qualityChecksTotal",
    "qualityChecksPassed",
    "qualityChecksFailed",
    "exceptionsRecorded",
    "taskDurationMinutes",
    "manualCorrections",
    "transparencyRating1to7",
    "controllabilityRating1to7",
    "workloadRating1to7",
    "metadataComplianceStatus"
  ];

  const availableFields = rows[0] ? Object.keys(rows[0]) : [];
  const missingRequiredFields = requiredFields.filter((field) => !availableFields.includes(field));
  const conditionIds = Array.from(new Set(rows.map((row) => row.conditionId).filter(Boolean))).sort();

  const conditionSummaries = conditionIds.map((conditionId) => {
    const conditionRows = rows.filter((row) => row.conditionId === conditionId);
    const skippedStepRates = conditionRows.map((row) => ratio(row.requiredStepsSkipped, row.requiredStepsTotal)).filter((value): value is number => value !== null);
    const evidenceCompleteness = conditionRows.map((row) => ratio(row.evidenceArtifactsProduced, row.evidenceArtifactsExpected)).filter((value): value is number => value !== null);
    const qualityPassRates = conditionRows.map((row) => ratio(row.qualityChecksPassed, row.qualityChecksTotal)).filter((value): value is number => value !== null);
    const exceptionDocumentationRates = conditionRows.map((row) => ratio(row.exceptionsRecorded, row.qualityChecksFailed)).filter((value): value is number => value !== null);
    const compliantRuns = conditionRows.filter((row) => row.metadataComplianceStatus.toLowerCase() === "compliant").length;
    const valueList = (field: string) => conditionRows.map((row) => toNumber(row[field])).filter((value): value is number => value !== null);

    return {
      conditionId,
      runsAnalyzed: conditionRows.length,
      medianSkippedStepRate: median(skippedStepRates),
      medianEvidenceCompletenessRatio: median(evidenceCompleteness),
      medianQualityPassRate: median(qualityPassRates),
      medianExceptionDocumentationRate: median(exceptionDocumentationRates),
      medianTaskDurationMinutes: median(valueList("taskDurationMinutes")),
      medianManualCorrections: median(valueList("manualCorrections")),
      medianTransparencyRating: median(valueList("transparencyRating1to7")),
      medianControllabilityRating: median(valueList("controllabilityRating1to7")),
      medianWorkloadRating: median(valueList("workloadRating1to7")),
      compliantReleaseShare: conditionRows.length > 0 ? compliantRuns / conditionRows.length : null
    };
  });

  const dataQualityChecks = [
    { id: "DQ-001", check: "analysis package is ready", status: analysisReady ? "ready" : "blocked" },
    { id: "DQ-002", check: "measurement data file exists", status: measurementText !== null ? "ready" : "blocked" },
    { id: "DQ-003", check: "measurement data contains rows", status: rows.length > 0 ? "ready" : "blocked" },
    { id: "DQ-004", check: "required fields are present", status: missingRequiredFields.length === 0 ? "ready" : "blocked" },
    { id: "DQ-005", check: "at least two conditions are present", status: conditionIds.length >= 2 ? "ready" : "blocked" },
    { id: "DQ-006", check: "condition summaries are computed", status: conditionSummaries.length > 0 ? "ready" : "blocked" },
    { id: "DQ-007", check: "statistical interpretation still requires manual review", status: "needs-manual-work" }
  ];

  const blockedItems = dataQualityChecks.filter((item) => item.status === "blocked");
  const readyForResultsInterpretation = analysisReady && blockedItems.length === 0;

  const overclaimGuard = {
    schemaVersion: "sodpub-pilot-results-overclaim-guard-1.116.0",
    allowedClaims: [
      "descriptive KPI summaries can be reported for the analyzed pilot runs",
      "condition differences can be described as pilot observations",
      "missing data and validity threats must be reported alongside results"
    ],
    forbiddenClaims: [
      "do not claim production readiness from these results alone",
      "do not claim general effectiveness beyond the participating organizations",
      "do not claim connector coverage without live connector validation",
      "do not report causal effects unless the executed design and data quality support that interpretation"
    ]
  };

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-results-computation-package-1.116.0",
    generatedAt: new Date().toISOString(),
    readyForResultsInterpretation,
    sourceEmpiricalAnalysisPackage: analysisPath,
    sourceEmpiricalAnalysisDecision: analysisDecisionPath,
    sourceMeasurementData: measurementDataPath,
    plannedRunsFromAnalysis: numberAt(typeof analysisPackage?.studyContext === "object" ? analysisPackage.studyContext : {}, "plannedRuns"),
    observedRows: rows.length,
    conditionsObserved: conditionIds,
    missingRequiredFields,
    conditionSummaries,
    dataQualityChecks,
    overclaimGuard,
    recommendedNextStep: readyForResultsInterpretation
      ? "review data quality, then write descriptive pilot results with validity limits"
      : "provide a complete filled measurement CSV and ready empirical analysis package before result interpretation"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-results-computation-package-decision-1.116.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForResultsInterpretation ? "pilot-empirical-results-computation-package-ready" : "pilot-empirical-results-computation-package-blocked",
    readyForResultsInterpretation,
    observedRows: rows.length,
    conditionsObserved: conditionIds.length,
    blockedItems: blockedItems.map((item) => item.id),
    missingRequiredFields,
    manualWorkRemaining: dataQualityChecks.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const interpretationGuardMd = [
    "# SODPUB Pilot Results Interpretation Guard",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Allowed claims",
    "",
    ...overclaimGuard.allowedClaims.map((claim) => `- ${claim}`),
    "",
    "## Forbidden claims",
    "",
    ...overclaimGuard.forbiddenClaims.map((claim) => `- ${claim}`),
    "",
    "## Data quality summary",
    "",
    `- Observed rows: ${rows.length}`,
    `- Conditions observed: ${conditionIds.length}`,
    `- Missing required fields: ${missingRequiredFields.length}`,
    `- Ready for results interpretation: ${readyForResultsInterpretation}`,
    ""
  ].join("\n");

  const summaryRows = [
    [
      "conditionId",
      "runsAnalyzed",
      "medianSkippedStepRate",
      "medianEvidenceCompletenessRatio",
      "medianQualityPassRate",
      "medianExceptionDocumentationRate",
      "medianTaskDurationMinutes",
      "medianManualCorrections",
      "medianTransparencyRating",
      "medianControllabilityRating",
      "medianWorkloadRating",
      "compliantReleaseShare"
    ],
    ...conditionSummaries.map((summary) => [
      summary.conditionId,
      String(summary.runsAnalyzed),
      summary.medianSkippedStepRate,
      summary.medianEvidenceCompletenessRatio,
      summary.medianQualityPassRate,
      summary.medianExceptionDocumentationRate,
      summary.medianTaskDurationMinutes,
      summary.medianManualCorrections,
      summary.medianTransparencyRating,
      summary.medianControllabilityRating,
      summary.medianWorkloadRating,
      summary.compliantReleaseShare
    ])
  ];

  const qualityRows = [
    ["id", "check", "status"],
    ...dataQualityChecks.map((item) => [item.id, item.check, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-results-computation-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-results-computation-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-condition-kpi-summary.csv"), summaryRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-results-interpretation-guard.md"), interpretationGuardMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-results-data-quality-checklist.csv"), qualityRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForResultsInterpretation) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
