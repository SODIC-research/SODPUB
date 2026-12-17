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

const arrayAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return [];
  const value = (obj as Record<string, unknown>)[key];
  return Array.isArray(value) ? value : [];
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-study-execution-package"));
  const writingPath = path.join(dataDir, "pilot-research-writing-package", "pilot-research-writing-package.json");
  const writingDecisionPath = path.join(dataDir, "pilot-research-writing-package", "pilot-research-writing-package-decision.json");

  const writingPackage = await readJson<GenericObject>(writingPath);
  const writingDecision = await readJson<GenericObject>(writingDecisionPath);

  const writingReady = textAt(writingDecision, "decision") === "pilot-research-writing-package-ready";
  const architectureNarrative = typeof writingPackage?.architectureNarrative === "object" && writingPackage.architectureNarrative !== null ? writingPackage.architectureNarrative as GenericObject : {};
  const contributionBoundary = arrayAt(writingPackage, "contributionBoundary") as Array<GenericObject>;

  const studyDesign = {
    schemaVersion: "sodpub-pilot-empirical-study-design-1.114.0",
    purpose: "Run a controlled pilot evaluation of workflow-based evidence generation for open data publishing.",
    primaryQuestion: "Does a workflow-driven evidence package reduce skipped publishing steps and improve evidence completeness compared with ad hoc or portal-native publishing?",
    studyType: "comparative pilot study",
    design: "within-organization repeated release tasks with three publishing conditions",
    minimumRecommendedOrganizations: 5,
    minimumRecommendedRunsPerCondition: 6,
    conditions: [
      { id: "COND-ADHOC", label: "ad hoc publishing", description: "technical person publishes without SODPUB and without a structured process template" },
      { id: "COND-PORTAL", label: "portal-native publishing", description: "publisher uses the default portal workflow and available native validation feedback" },
      { id: "COND-SODPUB", label: "SODPUB publishing", description: "publisher uses the workflow-driven SODPUB evidence pipeline" }
    ],
    participantRoles: [
      "operator",
      "data steward",
      "dataset owner",
      "quality reviewer",
      "legal reviewer"
    ],
    primaryMetrics: [
      "skipped required steps",
      "evidence completeness",
      "failed or exception-handled quality checks",
      "metadata compliance outcome",
      "release auditability"
    ],
    secondaryMetrics: [
      "task duration",
      "number of manual corrections",
      "perceived transparency",
      "perceived controllability",
      "perceived workload"
    ]
  };

  const organizations = [
    { orgId: "ORG-001", type: "municipal", country: "DE", status: "placeholder" },
    { orgId: "ORG-002", type: "municipal", country: "DE", status: "placeholder" },
    { orgId: "ORG-003", type: "national portal", country: "DACH", status: "placeholder" },
    { orgId: "ORG-004", type: "national portal", country: "DACH", status: "placeholder" },
    { orgId: "ORG-005", type: "national portal", country: "DACH", status: "placeholder" }
  ];

  const runMatrix = organizations.flatMap((org) =>
    studyDesign.conditions.flatMap((condition) =>
      Array.from({ length: studyDesign.minimumRecommendedRunsPerCondition }, (_, index) => ({
        runId: `${org.orgId}-${condition.id}-R${String(index + 1).padStart(2, "0")}`,
        organizationId: org.orgId,
        organizationType: org.type,
        conditionId: condition.id,
        conditionLabel: condition.label,
        runNumberWithinCondition: index + 1,
        datasetClass: "to-be-assigned",
        expectedArtifacts: condition.id === "COND-SODPUB" ? "workflow log; compliance report; metadata snapshot; exception records if applicable" : "release record; available portal log if applicable",
        status: "planned"
      }))
    )
  );

  const measurementTemplate = [
    "runId",
    "organizationId",
    "conditionId",
    "datasetClass",
    "requiredStepsTotal",
    "requiredStepsSkipped",
    "evidenceArtifactsExpected",
    "evidenceArtifactsProduced",
    "evidenceCompletenessRatio",
    "qualityChecksTotal",
    "qualityChecksPassed",
    "qualityChecksFailed",
    "exceptionsRecorded",
    "metadataComplianceStatus",
    "taskDurationMinutes",
    "manualCorrections",
    "transparencyRating1to7",
    "controllabilityRating1to7",
    "workloadRating1to7",
    "notes"
  ];

  const taskProtocol = [
    { step: "TASK-001", instruction: "Select or prepare the dataset assigned to the run.", expectedRecord: "dataset identifier and dataset class" },
    { step: "TASK-002", instruction: "Execute the assigned publishing condition without switching tools unless the condition permits it.", expectedRecord: "condition adherence note" },
    { step: "TASK-003", instruction: "Record every required process step, skipped step, failed check, exception, and manual correction.", expectedRecord: "run-level measurement sheet" },
    { step: "TASK-004", instruction: "Export or collect generated evidence artifacts after publication.", expectedRecord: "artifact list and artifact paths" },
    { step: "TASK-005", instruction: "Complete short post-run ratings for transparency, controllability, and workload.", expectedRecord: "three 1-to-7 ratings" },
    { step: "TASK-006", instruction: "Store the final metadata snapshot and release state for later comparison.", expectedRecord: "metadata snapshot or release record" }
  ];

  const analysisPlan = {
    schemaVersion: "sodpub-pilot-empirical-analysis-plan-1.114.0",
    descriptiveComparisons: [
      "median skipped required steps by condition",
      "median evidence completeness ratio by condition",
      "share of compliant releases by condition",
      "distribution of exception-handled failures by condition",
      "median transparency and controllability ratings by condition"
    ],
    recommendedTests: [
      "paired or blocked comparisons within organization when repeated observations are available",
      "effect-size reporting rather than only significance testing",
      "sensitivity check excluding incomplete runs",
      "qualitative error analysis for exception records and skipped steps"
    ],
    nonClaims: [
      "do not claim production readiness from pilot runs alone",
      "do not claim connector coverage without live connector validation",
      "do not generalize beyond participating organizations without a larger sample"
    ]
  };

  const readinessChecklist = [
    { id: "EXEC-001", item: "Research writing package is ready.", status: writingReady ? "ready" : "blocked" },
    { id: "EXEC-002", item: "Study conditions are defined.", status: studyDesign.conditions.length === 3 ? "ready" : "blocked" },
    { id: "EXEC-003", item: "Run matrix is generated.", status: runMatrix.length >= 90 ? "ready" : "blocked" },
    { id: "EXEC-004", item: "Measurement template is generated.", status: measurementTemplate.length >= 15 ? "ready" : "blocked" },
    { id: "EXEC-005", item: "Task protocol is generated.", status: taskProtocol.length >= 6 ? "ready" : "blocked" },
    { id: "EXEC-006", item: "Analysis plan is generated.", status: analysisPlan.descriptiveComparisons.length >= 5 ? "ready" : "blocked" },
    { id: "EXEC-007", item: "Real organizations, datasets, dates, and participants must be filled manually.", status: "needs-manual-work" },
    { id: "EXEC-008", item: "Ethics, consent, and local data protection requirements must be checked manually before participant involvement.", status: "needs-manual-work" }
  ];

  const blockedItems = readinessChecklist.filter((item) => item.status === "blocked");
  const readyForEmpiricalExecution = writingReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-study-execution-package-1.114.0",
    generatedAt: new Date().toISOString(),
    readyForEmpiricalExecution,
    sourceResearchWritingPackage: writingPath,
    sourceResearchWritingDecision: writingDecisionPath,
    contributionSource: textAt(architectureNarrative, "oneSentenceContribution"),
    contributionBoundaryLayers: contributionBoundary.map((item) => textAt(item, "layer")).filter(Boolean),
    studyDesign,
    organizations,
    runMatrixSummary: {
      organizations: organizations.length,
      conditions: studyDesign.conditions.length,
      plannedRuns: runMatrix.length,
      runsPerOrganization: studyDesign.conditions.length * studyDesign.minimumRecommendedRunsPerCondition
    },
    measurementTemplate,
    taskProtocol,
    analysisPlan,
    readinessChecklist,
    recommendedNextStep: readyForEmpiricalExecution
      ? "replace placeholder organizations and datasets with real pilot partners, then execute the run matrix"
      : "generate or fix the research writing package before empirical execution"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-study-execution-package-decision-1.114.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForEmpiricalExecution ? "pilot-empirical-study-execution-package-ready" : "pilot-empirical-study-execution-package-blocked",
    readyForEmpiricalExecution,
    plannedRuns: runMatrix.length,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: readinessChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const protocolMd = [
    "# SODPUB Pilot Empirical Study Execution Protocol",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Primary question",
    "",
    studyDesign.primaryQuestion,
    "",
    "## Conditions",
    "",
    ...studyDesign.conditions.map((condition) => `- ${condition.id}: ${condition.label}. ${condition.description}`),
    "",
    "## Task protocol",
    "",
    ...taskProtocol.map((step) => `- ${step.step}: ${step.instruction} Expected record: ${step.expectedRecord}.`),
    "",
    "## Analysis plan",
    "",
    ...analysisPlan.descriptiveComparisons.map((item) => `- ${item}`),
    "",
    "## Non-claims",
    "",
    ...analysisPlan.nonClaims.map((item) => `- ${item}`),
    ""
  ].join("\n");

  const runRows = [
    ["runId", "organizationId", "organizationType", "conditionId", "conditionLabel", "runNumberWithinCondition", "datasetClass", "expectedArtifacts", "status"],
    ...runMatrix.map((run) => [run.runId, run.organizationId, run.organizationType, run.conditionId, run.conditionLabel, String(run.runNumberWithinCondition), run.datasetClass, run.expectedArtifacts, run.status])
  ];

  const measurementRows = [
    measurementTemplate,
    ...runMatrix.map((run) => [
      run.runId,
      run.organizationId,
      run.conditionId,
      run.datasetClass,
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      "",
      ""
    ])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...readinessChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-study-execution-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-study-execution-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-study-protocol.md"), protocolMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-study-run-matrix.csv"), runRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-measurement-template.csv"), measurementRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-execution-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForEmpiricalExecution) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
