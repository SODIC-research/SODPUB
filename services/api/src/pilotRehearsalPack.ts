import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type PilotHandoverReport = {
  readyForPilotDeployment?: boolean;
  readinessDecision?: string;
  scenarioSummary?: Record<string, unknown> | null;
  allowedLimitations?: string[];
  requiredOperatorActions?: string[];
  nextMilestone?: string;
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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-rehearsal"));
  const handoverPath = path.join(dataDir, "pilot-deployment", "pilot-handover-report.json");
  const handover = await readJson<PilotHandoverReport>(handoverPath);

  const handoverPresent = Boolean(handover);
  const readyForPilotDeployment = handover?.readyForPilotDeployment === true;
  const passed = handoverPresent && readyForPilotDeployment;

  const rehearsalPlan = {
    schemaVersion: "sodpub-pilot-rehearsal-plan-1.91.0",
    generatedAt: new Date().toISOString(),
    readyForRehearsal: passed,
    sourceHandoverReport: handoverPath,
    rehearsalObjective: "Run one end-to-end SODPUB pilot rehearsal with explicit human roles, observed workflow steps, and archived evidence.",
    roles: [
      { role: "operator", responsibility: "starts job, uploads dataset, monitors workflow status" },
      { role: "data-steward", responsibility: "reviews suggestions, updates data dictionary and publication metadata" },
      { role: "privacy-reviewer", responsibility: "reviews approval/signoff evidence where applicable" },
      { role: "admin", responsibility: "observes readiness gates, handles stop/go decision and incident escalation" },
      { role: "observer", responsibility: "records timestamps, friction points, and qualitative feedback" }
    ],
    agenda: [
      { step: 1, durationMinutes: 10, activity: "Pre-brief and role confirmation" },
      { step: 2, durationMinutes: 10, activity: "Environment check with npm run doctor" },
      { step: 3, durationMinutes: 15, activity: "Run npm run research -- pilot:release and archive generated reports" },
      { step: 4, durationMinutes: 25, activity: "Execute one representative dataset publishing run through the API/frontend" },
      { step: 5, durationMinutes: 15, activity: "Inspect evidence package, readiness gate, and deployment pack" },
      { step: 6, durationMinutes: 15, activity: "Debrief, friction log review, and go/no-go decision" }
    ],
    requiredInputs: [
      "pilot dataset",
      "confirmed target publication environment",
      "role assignments",
      "operator machine with Node.js and npm",
      "decision on whether Neo4j configured mode is required"
    ],
    requiredOutputs: [
      "completed evidence package",
      "pilot readiness report",
      "pilot deployment pack",
      "pilot rehearsal observation log",
      "pilot rehearsal decision record"
    ]
  };

  const observationLogTemplate = {
    schemaVersion: "sodpub-pilot-rehearsal-observation-log-template-1.91.0",
    generatedAt: new Date().toISOString(),
    fields: [
      "timestamp",
      "role",
      "workflowStep",
      "observedAction",
      "expectedOutcome",
      "actualOutcome",
      "frictionLevel",
      "note",
      "followUpOwner"
    ],
    frictionScale: [
      { value: 0, label: "no friction" },
      { value: 1, label: "minor hesitation" },
      { value: 2, label: "requires clarification" },
      { value: 3, label: "blocks role without support" },
      { value: 4, label: "blocks pilot continuation" }
    ],
    initialRows: []
  };

  const decisionRecord = {
    schemaVersion: "sodpub-pilot-rehearsal-decision-record-1.91.0",
    generatedAt: new Date().toISOString(),
    readyForRehearsal: passed,
    decision: passed ? "pilot-rehearsal-ready" : "pilot-rehearsal-blocked",
    blockingReason: passed ? null : "pilot deployment handover report is missing or not ready",
    acceptanceCriteria: [
      "pilot:release passes before rehearsal starts",
      "operator can identify all generated evidence locations",
      "data steward can complete review and metadata stewardship without developer support",
      "readiness and deployment reports are archived",
      "no severity-4 friction item remains unresolved"
    ],
    allowedLimitations: handover?.allowedLimitations ?? [],
    recommendedNextStep: passed ? "schedule pilot rehearsal and assign observer" : "rerun npm run research -- pilot:release and inspect deployment pack blockers"
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-rehearsal-plan.json"), JSON.stringify(rehearsalPlan, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-rehearsal-observation-log-template.json"), JSON.stringify(observationLogTemplate, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-rehearsal-decision-record.json"), JSON.stringify(decisionRecord, null, 2), "utf-8");

  console.log(JSON.stringify(decisionRecord, null, 2));
  if (!passed) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
