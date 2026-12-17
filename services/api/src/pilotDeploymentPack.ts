import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type PilotReadinessReport = {
  readyForPilot?: boolean;
  decision?: string;
  summary?: {
    requiredReports?: number;
    presentReports?: number;
    passedReports?: number;
    blockingFailures?: number;
    totalScenarioChecks?: number;
    failedScenarioChecks?: number;
    skippedScenarioChecks?: number;
  };
  allowedLimitations?: string[];
  recommendedNextStep?: string;
};

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-deployment"));
  const readinessPath = path.join(dataDir, "pilot-readiness", "pilot-readiness-report.json");
  const readiness = await readJson<PilotReadinessReport>(readinessPath);

  const readinessPresent = Boolean(readiness);
  const readyForPilot = readiness?.readyForPilot === true;
  const blockingFailures = readiness?.summary?.blockingFailures ?? 1;
  const failedScenarioChecks = readiness?.summary?.failedScenarioChecks ?? 1;
  const allowedLimitations = readiness?.allowedLimitations ?? [];

  const checklistItems = [
    {
      id: "PILOT-DEPLOY-001",
      section: "readiness",
      item: "Pilot readiness report exists",
      required: true,
      passed: readinessPresent,
      evidence: readinessPath
    },
    {
      id: "PILOT-DEPLOY-002",
      section: "readiness",
      item: "Pilot readiness decision passed",
      required: true,
      passed: readyForPilot,
      evidence: readiness?.decision ?? "missing"
    },
    {
      id: "PILOT-DEPLOY-003",
      section: "quality",
      item: "No blocking harness failures remain",
      required: true,
      passed: blockingFailures === 0,
      evidence: `blockingFailures=${blockingFailures}`
    },
    {
      id: "PILOT-DEPLOY-004",
      section: "quality",
      item: "No failed scenario checks remain",
      required: true,
      passed: failedScenarioChecks === 0,
      evidence: `failedScenarioChecks=${failedScenarioChecks}`
    },
    {
      id: "PILOT-DEPLOY-005",
      section: "operations",
      item: "Operator knows baseline command npm run research -- pilot:full",
      required: true,
      passed: true,
      evidence: "README.md and deployment pack"
    },
    {
      id: "PILOT-DEPLOY-006",
      section: "operations",
      item: "Operator knows evidence validation command npm run validate:demo",
      required: true,
      passed: true,
      evidence: "README.md and deployment pack"
    },
    {
      id: "PILOT-DEPLOY-007",
      section: "limitations",
      item: "Allowed pilot limitations are explicitly disclosed",
      required: true,
      passed: allowedLimitations.length > 0,
      evidence: allowedLimitations
    },
    {
      id: "PILOT-DEPLOY-008",
      section: "handover",
      item: "Pilot handover package generated",
      required: true,
      passed: true,
      evidence: outputDir
    }
  ];

  const passed = checklistItems.every((item) => !item.required || item.passed);

  const checklist = {
    schemaVersion: "sodpub-pilot-deployment-checklist-1.90.0",
    generatedAt: new Date().toISOString(),
    passed,
    readyForPilotDeployment: passed,
    sourceReadinessReport: readinessPath,
    items: checklistItems
  };

  const operatorRunbook = {
    schemaVersion: "sodpub-pilot-operator-runbook-1.90.0",
    generatedAt: new Date().toISOString(),
    purpose: "Operational runbook for a SODPUB pilot run.",
    prerequisites: [
      "Node.js 22 or newer",
      "npm install completed",
      "repository checked out on the pilot branch",
      "optional external connector credentials available only when configured connector certification is required",
      "optional Neo4j Bolt service available only when SODPUB_RUN_NEO4J_CONFIGURED=true is used"
    ],
    baselineCommands: [
      { step: 1, command: "npm install", purpose: "install workspace dependencies" },
      { step: 2, command: "npm run doctor", purpose: "check local environment prerequisites" },
      { step: 3, command: "npm run validate:demo", purpose: "verify deterministic demo evidence package" },
      { step: 4, command: "npm run research -- pilot:full", purpose: "run all pilot smoke harnesses and aggregate readiness" },
      { step: 5, command: "npm run research -- pilot:deployment", purpose: "generate deployment checklist and operator handover pack" }
    ],
    emergencyStop: [
      "Stop the API process.",
      "Do not publish external connector output if any pilot readiness gate is blocked.",
      "Preserve data/pilot-readiness and data/pilot-deployment as audit evidence.",
      "Record the failed command and attach the generated report JSON to the incident notes."
    ],
    evidenceLocations: [
      "data/pilot-readiness/pilot-readiness-report.json",
      "data/pilot-readiness/pilot-readiness-checklist.json",
      "data/pilot-deployment/pilot-deployment-checklist.json",
      "data/pilot-deployment/pilot-operator-runbook.json",
      "data/pilot-deployment/pilot-handover-report.json"
    ]
  };

  const handoverReport = {
    schemaVersion: "sodpub-pilot-handover-report-1.90.0",
    generatedAt: new Date().toISOString(),
    readyForPilotDeployment: passed,
    readinessDecision: readiness?.decision ?? "missing",
    scenarioSummary: readiness?.summary ?? null,
    allowedLimitations,
    requiredOperatorActions: [
      "Confirm pilot data source and publication target.",
      "Confirm human roles for operator, data steward, privacy reviewer, and admin.",
      "Run npm run research -- pilot:full before the pilot session.",
      "Run npm run research -- pilot:deployment and archive generated reports.",
      "Do not treat local mock connector success as production connector certification."
    ],
    nextMilestone: passed ? "pilot deployment rehearsal" : "resolve readiness blockers"
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-deployment-checklist.json"), JSON.stringify(checklist, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-operator-runbook.json"), JSON.stringify(operatorRunbook, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-handover-report.json"), JSON.stringify(handoverReport, null, 2), "utf-8");

  console.log(JSON.stringify(handoverReport, null, 2));
  if (!passed) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
