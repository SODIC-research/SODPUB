import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type ReportInput = {
  key: string;
  label: string;
  path: string;
  required: boolean;
  allowSkipped?: boolean;
};

type GateInputResult = {
  key: string;
  label: string;
  path: string;
  required: boolean;
  present: boolean;
  passed: boolean;
  skipped: number;
  total: number;
  failed: number;
  schemaVersion: string | null;
  detail: string;
};

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const numeric = (value: unknown) => typeof value === "number" ? value : 0;

const inspectReport = async (input: ReportInput): Promise<GateInputResult> => {
  const payload = await readJson<Record<string, unknown>>(input.path);
  if (!payload) {
    return {
      key: input.key,
      label: input.label,
      path: input.path,
      required: input.required,
      present: false,
      passed: !input.required,
      skipped: 0,
      total: 0,
      failed: input.required ? 1 : 0,
      schemaVersion: null,
      detail: input.required ? "required report missing" : "optional report missing"
    };
  }

  const summary = typeof payload.summary === "object" && payload.summary !== null ? payload.summary as Record<string, unknown> : {};
  const skipped = numeric(summary.skipped);
  const failed = numeric(summary.failed);
  const total = numeric(summary.total);
  const passed = payload.passed === true && failed === 0 && (!skipped || input.allowSkipped === true);

  return {
    key: input.key,
    label: input.label,
    path: input.path,
    required: input.required,
    present: true,
    passed,
    skipped,
    total,
    failed,
    schemaVersion: typeof payload.schemaVersion === "string" ? payload.schemaVersion : null,
    detail: passed ? "passed" : skipped && input.allowSkipped ? "passed with allowed skipped checks" : "failed or contains disallowed skipped checks"
  };
};

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-readiness"));

  const inputs: ReportInput[] = [
    {
      key: "apiIntegration",
      label: "API integration harness",
      path: path.join(dataDir, "api-integration", "api-integration-test-report.json"),
      required: true
    },
    {
      key: "connectorSmoke",
      label: "Connector fail-closed smoke harness",
      path: path.join(dataDir, "connector-smoke", "connector-smoke-test-report.json"),
      required: true
    },
    {
      key: "configuredConnectors",
      label: "Configured connector local mock harness",
      path: path.join(dataDir, "configured-connectors", "configured-connector-test-report.json"),
      required: true
    },
    {
      key: "neo4jConfigured",
      label: "Conditional Neo4j configured harness",
      path: path.join(dataDir, "neo4j-configured", "neo4j-configured-test-report.json"),
      required: true,
      allowSkipped: true
    },
    {
      key: "frontendSmoke",
      label: "Frontend static smoke harness",
      path: path.join(dataDir, "frontend-smoke", "frontend-smoke-test-report.json"),
      required: true
    }
  ];

  const results = await Promise.all(inputs.map(inspectReport));
  const blockingFailures = results.filter((result) => !result.passed);
  const readyForPilot = blockingFailures.length === 0;

  const report = {
    schemaVersion: "sodpub-pilot-readiness-report-1.89.0",
    generatedAt: new Date().toISOString(),
    readyForPilot,
    decision: readyForPilot ? "pilot-readiness-passed" : "pilot-readiness-blocked",
    summary: {
      requiredReports: results.filter((result) => result.required).length,
      presentReports: results.filter((result) => result.present).length,
      passedReports: results.filter((result) => result.passed).length,
      blockingFailures: blockingFailures.length,
      totalScenarioChecks: results.reduce((sum, result) => sum + result.total, 0),
      failedScenarioChecks: results.reduce((sum, result) => sum + result.failed, 0),
      skippedScenarioChecks: results.reduce((sum, result) => sum + result.skipped, 0)
    },
    results,
    blockingFailures,
    allowedLimitations: [
      "Neo4j configured harness may be skipped in baseline CI unless SODPUB_RUN_NEO4J_CONFIGURED=true is provided with Bolt credentials.",
      "Frontend smoke harness is static and does not replace browser automation.",
      "Configured connector harness uses local mocks and does not certify production external services."
    ],
    recommendedNextStep: readyForPilot
      ? "prepare pilot deployment checklist and operator-facing runbook"
      : "fix blocking harness failures before pilot deployment"
  };

  const checklist = {
    schemaVersion: "sodpub-pilot-readiness-checklist-1.89.0",
    generatedAt: new Date().toISOString(),
    items: [
      { item: "API integration harness passed", passed: results.find((result) => result.key === "apiIntegration")?.passed === true },
      { item: "Connector fail-closed smoke harness passed", passed: results.find((result) => result.key === "connectorSmoke")?.passed === true },
      { item: "Configured connector local mock harness passed", passed: results.find((result) => result.key === "configuredConnectors")?.passed === true },
      { item: "Neo4j configured harness handled explicitly", passed: results.find((result) => result.key === "neo4jConfigured")?.passed === true },
      { item: "Frontend static smoke harness passed", passed: results.find((result) => result.key === "frontendSmoke")?.passed === true }
    ]
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-readiness-report.json"), JSON.stringify(report, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-readiness-checklist.json"), JSON.stringify(checklist, null, 2), "utf-8");

  console.log(JSON.stringify(report, null, 2));
  if (!readyForPilot) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
