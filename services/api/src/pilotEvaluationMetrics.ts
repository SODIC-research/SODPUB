import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type GenericReport = Record<string, unknown>;

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const numberAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return 0;
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "number" ? value : 0;
};

const booleanAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return false;
  return (obj as Record<string, unknown>)[key] === true;
};

const stringAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return "";
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
};

const csvEscape = (value: unknown) => {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
};

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-evaluation-metrics"));

  const readiness = await readJson<GenericReport>(path.join(dataDir, "pilot-readiness", "pilot-readiness-report.json"));
  const deployment = await readJson<GenericReport>(path.join(dataDir, "pilot-deployment", "pilot-handover-report.json"));
  const rehearsal = await readJson<GenericReport>(path.join(dataDir, "pilot-rehearsal", "pilot-rehearsal-decision-record.json"));
  const execution = await readJson<GenericReport>(path.join(dataDir, "pilot-rehearsal-execution", "pilot-rehearsal-execution-readiness.json"));
  const dataset = await readJson<GenericReport>(path.join(dataDir, "pilot-dataset-execution", "pilot-dataset-execution-report.json"));

  const readinessSummary = readiness?.summary;
  const datasetSummary = dataset?.summary;

  const metrics = {
    schemaVersion: "sodpub-pilot-evaluation-metrics-1.94.0",
    generatedAt: new Date().toISOString(),
    readiness: {
      readyForPilot: booleanAt(readiness, "readyForPilot"),
      decision: stringAt(readiness, "decision"),
      totalScenarioChecks: numberAt(readinessSummary, "totalScenarioChecks"),
      failedScenarioChecks: numberAt(readinessSummary, "failedScenarioChecks"),
      skippedScenarioChecks: numberAt(readinessSummary, "skippedScenarioChecks"),
      blockingFailures: numberAt(readinessSummary, "blockingFailures")
    },
    deployment: {
      readyForPilotDeployment: booleanAt(deployment, "readyForPilotDeployment"),
      readinessDecision: stringAt(deployment, "readinessDecision")
    },
    rehearsal: {
      readyForRehearsal: booleanAt(rehearsal, "readyForRehearsal"),
      decision: stringAt(rehearsal, "decision")
    },
    execution: {
      readyForRehearsalExecution: booleanAt(execution, "readyForRehearsalExecution"),
      decision: stringAt(execution, "decision")
    },
    datasetExecution: {
      passed: booleanAt(dataset, "passed"),
      jobId: stringAt(dataset, "jobId"),
      totalSteps: numberAt(datasetSummary, "totalSteps"),
      failedSteps: numberAt(datasetSummary, "failedSteps"),
      artifactCount: numberAt(datasetSummary, "artifactCount"),
      checksumCount: numberAt(datasetSummary, "checksumCount"),
      jobFileCount: numberAt(datasetSummary, "jobFileCount"),
      packageSizeBytes: numberAt(datasetSummary, "packageSizeBytes")
    }
  };

  const compositeReadinessScoreParts = [
    metrics.readiness.readyForPilot,
    metrics.deployment.readyForPilotDeployment,
    metrics.rehearsal.readyForRehearsal,
    metrics.execution.readyForRehearsalExecution,
    metrics.datasetExecution.passed
  ];
  const compositeReadinessScore = compositeReadinessScoreParts.filter(Boolean).length / compositeReadinessScoreParts.length;
  const blockerCount = metrics.readiness.blockingFailures + metrics.readiness.failedScenarioChecks + metrics.datasetExecution.failedSteps;

  const evaluationSummary = {
    schemaVersion: "sodpub-pilot-evaluation-summary-1.94.0",
    generatedAt: new Date().toISOString(),
    evaluable: compositeReadinessScore === 1 && blockerCount === 0,
    compositeReadinessScore,
    blockerCount,
    metrics,
    interpretation: compositeReadinessScore === 1 && blockerCount === 0
      ? "The pilot evidence chain is complete enough for an observed pilot evaluation run."
      : "The pilot evidence chain has blockers that should be resolved before an observed pilot evaluation run.",
    limitations: [
      "This metrics layer summarizes generated artifacts and does not replace empirical user observations.",
      "A real pilot evaluation still requires filled observation logs and participant feedback.",
      "Local connector mocks are not production connector certification."
    ],
    recommendedNextStep: compositeReadinessScore === 1 && blockerCount === 0
      ? "conduct observed pilot run and fill the observation workbook"
      : "resolve blockers in readiness, deployment, rehearsal, execution, or dataset execution reports"
  };

  const rows = [
    ["metric", "value"],
    ["compositeReadinessScore", compositeReadinessScore],
    ["blockerCount", blockerCount],
    ["readyForPilot", metrics.readiness.readyForPilot],
    ["readyForPilotDeployment", metrics.deployment.readyForPilotDeployment],
    ["readyForRehearsal", metrics.rehearsal.readyForRehearsal],
    ["readyForRehearsalExecution", metrics.execution.readyForRehearsalExecution],
    ["datasetExecutionPassed", metrics.datasetExecution.passed],
    ["totalScenarioChecks", metrics.readiness.totalScenarioChecks],
    ["failedScenarioChecks", metrics.readiness.failedScenarioChecks],
    ["skippedScenarioChecks", metrics.readiness.skippedScenarioChecks],
    ["datasetArtifactCount", metrics.datasetExecution.artifactCount],
    ["datasetChecksumCount", metrics.datasetExecution.checksumCount],
    ["datasetJobFileCount", metrics.datasetExecution.jobFileCount],
    ["datasetPackageSizeBytes", metrics.datasetExecution.packageSizeBytes]
  ];
  const csv = rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n";

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-evaluation-metrics.json"), JSON.stringify(metrics, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-evaluation-summary.json"), JSON.stringify(evaluationSummary, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-evaluation-metrics.csv"), csv, "utf-8");

  console.log(JSON.stringify(evaluationSummary, null, 2));
  if (!evaluationSummary.evaluable) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
