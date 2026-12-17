import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type GenericObject = Record<string, unknown>;

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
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

const arrayAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return [];
  const value = (obj as Record<string, unknown>)[key];
  return Array.isArray(value) ? value : [];
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-analysis-package"));
  const executionPath = path.join(dataDir, "pilot-empirical-study-execution-package", "pilot-empirical-study-execution-package.json");
  const executionDecisionPath = path.join(dataDir, "pilot-empirical-study-execution-package", "pilot-empirical-study-execution-package-decision.json");

  const executionPackage = await readJson<GenericObject>(executionPath);
  const executionDecision = await readJson<GenericObject>(executionDecisionPath);

  const executionReady = textAt(executionDecision, "decision") === "pilot-empirical-study-execution-package-ready";
  const studyDesign = typeof executionPackage?.studyDesign === "object" && executionPackage.studyDesign !== null ? executionPackage.studyDesign as GenericObject : {};
  const runMatrixSummary = typeof executionPackage?.runMatrixSummary === "object" && executionPackage.runMatrixSummary !== null ? executionPackage.runMatrixSummary as GenericObject : {};
  const measurementTemplate = arrayAt(executionPackage, "measurementTemplate").map(String);
  const analysisPlanSource = typeof executionPackage?.analysisPlan === "object" && executionPackage.analysisPlan !== null ? executionPackage.analysisPlan as GenericObject : {};

  const kpiDefinitions = [
    {
      id: "KPI-001",
      name: "Skipped-step rate",
      formula: "requiredStepsSkipped / requiredStepsTotal",
      lowerIsBetter: true,
      requiredFields: ["requiredStepsSkipped", "requiredStepsTotal"]
    },
    {
      id: "KPI-002",
      name: "Evidence completeness ratio",
      formula: "evidenceArtifactsProduced / evidenceArtifactsExpected",
      lowerIsBetter: false,
      requiredFields: ["evidenceArtifactsProduced", "evidenceArtifactsExpected"]
    },
    {
      id: "KPI-003",
      name: "Quality pass rate",
      formula: "qualityChecksPassed / qualityChecksTotal",
      lowerIsBetter: false,
      requiredFields: ["qualityChecksPassed", "qualityChecksTotal"]
    },
    {
      id: "KPI-004",
      name: "Exception documentation rate",
      formula: "exceptionsRecorded / qualityChecksFailed",
      lowerIsBetter: false,
      requiredFields: ["exceptionsRecorded", "qualityChecksFailed"]
    },
    {
      id: "KPI-005",
      name: "Median task duration",
      formula: "median(taskDurationMinutes)",
      lowerIsBetter: true,
      requiredFields: ["taskDurationMinutes"]
    },
    {
      id: "KPI-006",
      name: "Median transparency rating",
      formula: "median(transparencyRating1to7)",
      lowerIsBetter: false,
      requiredFields: ["transparencyRating1to7"]
    },
    {
      id: "KPI-007",
      name: "Median controllability rating",
      formula: "median(controllabilityRating1to7)",
      lowerIsBetter: false,
      requiredFields: ["controllabilityRating1to7"]
    },
    {
      id: "KPI-008",
      name: "Median workload rating",
      formula: "median(workloadRating1to7)",
      lowerIsBetter: true,
      requiredFields: ["workloadRating1to7"]
    }
  ];

  const comparisonPlan = [
    { id: "CMP-001", contrast: "SODPUB vs ad hoc publishing", target: "skipped-step rate", expectedDirection: "lower for SODPUB" },
    { id: "CMP-002", contrast: "SODPUB vs portal-native publishing", target: "evidence completeness ratio", expectedDirection: "higher for SODPUB" },
    { id: "CMP-003", contrast: "SODPUB vs both baselines", target: "release auditability", expectedDirection: "higher for SODPUB" },
    { id: "CMP-004", contrast: "SODPUB vs both baselines", target: "task duration", expectedDirection: "unknown; report trade-off" },
    { id: "CMP-005", contrast: "SODPUB vs both baselines", target: "perceived transparency and controllability", expectedDirection: "higher for SODPUB" }
  ];

  const missingDataRules = [
    { id: "MISS-001", field: "requiredStepsTotal", rule: "run is not analyzable for skipped-step rate when missing or zero" },
    { id: "MISS-002", field: "evidenceArtifactsExpected", rule: "run is not analyzable for evidence completeness when missing or zero" },
    { id: "MISS-003", field: "qualityChecksTotal", rule: "quality pass rate is reported as not applicable when no quality checks were expected" },
    { id: "MISS-004", field: "ratings", rule: "perception metrics are analyzed only for participants who completed post-run ratings" },
    { id: "MISS-005", field: "notes", rule: "qualitative notes remain optional but must be retained for error analysis" }
  ];

  const resultTableTemplate = [
    "conditionId",
    "conditionLabel",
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
    "compliantReleaseShare",
    "interpretation"
  ];

  const visualizationPlan = [
    { id: "VIS-001", chart: "boxplot", metric: "skipped-step rate by condition", purpose: "show process completeness differences" },
    { id: "VIS-002", chart: "boxplot", metric: "evidence completeness ratio by condition", purpose: "show artifact completeness differences" },
    { id: "VIS-003", chart: "stacked bar", metric: "metadata compliance status by condition", purpose: "show compliance distribution" },
    { id: "VIS-004", chart: "dot plot", metric: "paired organization-level condition differences", purpose: "show organization-level effects" },
    { id: "VIS-005", chart: "heatmap", metric: "missing data by field and condition", purpose: "show measurement reliability" }
  ];

  const validityThreats = [
    { id: "VAL-001", threat: "small organization sample", mitigation: "report descriptive statistics and effect sizes; avoid broad generalization" },
    { id: "VAL-002", threat: "learning effects across repeated runs", mitigation: "counterbalance condition order or record run order for sensitivity analysis" },
    { id: "VAL-003", threat: "dataset difficulty variation", mitigation: "record dataset class and compare similar dataset classes where possible" },
    { id: "VAL-004", threat: "self-reported perception bias", mitigation: "treat ratings as secondary outcomes" },
    { id: "VAL-005", threat: "prototype-specific implementation limits", mitigation: "separate architecture contribution from production-readiness claims" }
  ];

  const analysisReadinessChecklist = [
    { id: "ANALYZE-001", item: "Empirical execution package is ready.", status: executionReady ? "ready" : "blocked" },
    { id: "ANALYZE-002", item: "Measurement template contains required fields.", status: measurementTemplate.includes("requiredStepsSkipped") && measurementTemplate.includes("evidenceArtifactsProduced") ? "ready" : "blocked" },
    { id: "ANALYZE-003", item: "KPI definitions are generated.", status: kpiDefinitions.length >= 8 ? "ready" : "blocked" },
    { id: "ANALYZE-004", item: "Comparison plan is generated.", status: comparisonPlan.length >= 5 ? "ready" : "blocked" },
    { id: "ANALYZE-005", item: "Missing-data rules are generated.", status: missingDataRules.length >= 5 ? "ready" : "blocked" },
    { id: "ANALYZE-006", item: "Result table template is generated.", status: resultTableTemplate.length >= 10 ? "ready" : "blocked" },
    { id: "ANALYZE-007", item: "Real filled measurement data must be collected before statistical results are produced.", status: "needs-manual-work" },
    { id: "ANALYZE-008", item: "Statistical interpretation must be manually checked against sample size and study execution quality.", status: "needs-manual-work" }
  ];

  const blockedItems = analysisReadinessChecklist.filter((item) => item.status === "blocked");
  const readyForEmpiricalAnalysis = executionReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-analysis-package-1.115.0",
    generatedAt: new Date().toISOString(),
    readyForEmpiricalAnalysis,
    sourceEmpiricalExecutionPackage: executionPath,
    sourceEmpiricalExecutionDecision: executionDecisionPath,
    studyContext: {
      purpose: textAt(studyDesign, "purpose"),
      primaryQuestion: textAt(studyDesign, "primaryQuestion"),
      plannedRuns: numberAt(runMatrixSummary, "plannedRuns"),
      organizations: numberAt(runMatrixSummary, "organizations"),
      conditions: numberAt(runMatrixSummary, "conditions")
    },
    measurementFields: measurementTemplate,
    sourceAnalysisPlan: analysisPlanSource,
    kpiDefinitions,
    comparisonPlan,
    missingDataRules,
    resultTableTemplate,
    visualizationPlan,
    validityThreats,
    analysisReadinessChecklist,
    recommendedNextStep: readyForEmpiricalAnalysis
      ? "collect filled measurement data from pilot runs, then compute KPI summaries by condition"
      : "fix empirical execution package or measurement template before analysis"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-analysis-package-decision-1.115.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForEmpiricalAnalysis ? "pilot-empirical-analysis-package-ready" : "pilot-empirical-analysis-package-blocked",
    readyForEmpiricalAnalysis,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: analysisReadinessChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    kpiCount: kpiDefinitions.length,
    comparisonCount: comparisonPlan.length,
    visualizationCount: visualizationPlan.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const analysisMd = [
    "# SODPUB Pilot Empirical Analysis Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Study context",
    "",
    `- Primary question: ${packageReport.studyContext.primaryQuestion || "n/a"}`,
    `- Planned runs: ${packageReport.studyContext.plannedRuns ?? "n/a"}`,
    `- Organizations: ${packageReport.studyContext.organizations ?? "n/a"}`,
    `- Conditions: ${packageReport.studyContext.conditions ?? "n/a"}`,
    "",
    "## KPI definitions",
    "",
    ...kpiDefinitions.map((kpi) => `- ${kpi.id}: ${kpi.name}; formula=${kpi.formula}; lowerIsBetter=${kpi.lowerIsBetter}`),
    "",
    "## Comparison plan",
    "",
    ...comparisonPlan.map((item) => `- ${item.id}: ${item.contrast}; target=${item.target}; expected=${item.expectedDirection}`),
    "",
    "## Missing-data rules",
    "",
    ...missingDataRules.map((item) => `- ${item.id}: ${item.field}; ${item.rule}`),
    "",
    "## Validity threats",
    "",
    ...validityThreats.map((item) => `- ${item.id}: ${item.threat}; mitigation=${item.mitigation}`),
    "",
    "## Overclaim boundary",
    "",
    "This package prepares analysis. It does not produce empirical results until real filled measurement data from executed pilot runs are available.",
    ""
  ].join("\n");

  const kpiRows = [
    ["id", "name", "formula", "lowerIsBetter", "requiredFields"],
    ...kpiDefinitions.map((kpi) => [kpi.id, kpi.name, kpi.formula, String(kpi.lowerIsBetter), kpi.requiredFields.join(";")])
  ];

  const resultRows = [
    resultTableTemplate,
    ...["COND-ADHOC", "COND-PORTAL", "COND-SODPUB"].map((condition) => [condition, "", "", "", "", "", "", "", "", "", "", "", "", ""])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...analysisReadinessChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-analysis-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-analysis-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-analysis-plan.md"), analysisMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-kpi-definitions.csv"), kpiRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-result-table-template.csv"), resultRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-analysis-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForEmpiricalAnalysis) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
