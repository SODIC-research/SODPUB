import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

type RehearsalDecisionRecord = {
  readyForRehearsal?: boolean;
  decision?: string;
  acceptanceCriteria?: string[];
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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-rehearsal-execution"));
  const decisionPath = path.join(dataDir, "pilot-rehearsal", "pilot-rehearsal-decision-record.json");
  const decision = await readJson<RehearsalDecisionRecord>(decisionPath);

  const decisionPresent = Boolean(decision);
  const readyForRehearsal = decision?.readyForRehearsal === true;
  const passed = decisionPresent && readyForRehearsal;

  const sessionBrief = {
    schemaVersion: "sodpub-pilot-rehearsal-session-brief-1.92.0",
    generatedAt: new Date().toISOString(),
    readyForSession: passed,
    sourceDecisionRecord: decisionPath,
    sessionGoal: "Execute one observed SODPUB pilot rehearsal and capture operator friction, evidence usability, and go/no-go evidence.",
    rolesToConfirm: [
      "operator",
      "data-steward",
      "privacy-reviewer",
      "admin",
      "observer"
    ],
    openingChecklist: [
      "Confirm dataset and target publication context.",
      "Confirm role assignments.",
      "Confirm npm run research -- pilot:release passed.",
      "Confirm observation log owner.",
      "Confirm stop/go authority.",
      "Confirm generated evidence archive location."
    ],
    stopConditions: [
      "pilot:release fails immediately before the session",
      "operator cannot start the workflow without developer intervention",
      "data steward cannot complete review due to missing evidence or unclear UI state",
      "external publication target is misconfigured and no dry-run fallback is available",
      "any severity-4 friction item appears and cannot be resolved during the rehearsal"
    ]
  };

  const observationWorkbook = {
    schemaVersion: "sodpub-pilot-rehearsal-observation-workbook-1.92.0",
    generatedAt: new Date().toISOString(),
    rows: [
      { id: "OBS-001", phase: "pre-brief", role: "observer", prompt: "Were all roles assigned before the run?", frictionLevel: null, note: "" },
      { id: "OBS-002", phase: "environment", role: "operator", prompt: "Could the operator run npm run doctor without support?", frictionLevel: null, note: "" },
      { id: "OBS-003", phase: "readiness", role: "admin", prompt: "Could the admin interpret the pilot readiness report?", frictionLevel: null, note: "" },
      { id: "OBS-004", phase: "upload", role: "operator", prompt: "Could the operator upload the dataset and identify the job id?", frictionLevel: null, note: "" },
      { id: "OBS-005", phase: "review", role: "data-steward", prompt: "Could the data steward understand and complete review decisions?", frictionLevel: null, note: "" },
      { id: "OBS-006", phase: "stewardship", role: "data-steward", prompt: "Could the data steward edit dictionary and metadata evidence?", frictionLevel: null, note: "" },
      { id: "OBS-007", phase: "approval", role: "privacy-reviewer", prompt: "Could the reviewer find and interpret signoff evidence?", frictionLevel: null, note: "" },
      { id: "OBS-008", phase: "evidence", role: "admin", prompt: "Could the admin locate the final evidence package and checksums?", frictionLevel: null, note: "" },
      { id: "OBS-009", phase: "debrief", role: "observer", prompt: "Were unresolved blockers identified with owners?", frictionLevel: null, note: "" }
    ],
    frictionScale: [
      { value: 0, label: "no friction" },
      { value: 1, label: "minor hesitation" },
      { value: 2, label: "requires clarification" },
      { value: 3, label: "blocks role without support" },
      { value: 4, label: "blocks pilot continuation" }
    ]
  };

  const acceptanceWorksheet = {
    schemaVersion: "sodpub-pilot-rehearsal-acceptance-worksheet-1.92.0",
    generatedAt: new Date().toISOString(),
    readyForSession: passed,
    criteria: [
      { id: "ACC-001", criterion: "pilot:release passed before rehearsal", required: true, status: "pending" },
      { id: "ACC-002", criterion: "operator completed upload and job tracking without developer support", required: true, status: "pending" },
      { id: "ACC-003", criterion: "data steward completed review and stewardship tasks without developer support", required: true, status: "pending" },
      { id: "ACC-004", criterion: "admin located readiness, deployment, and evidence reports", required: true, status: "pending" },
      { id: "ACC-005", criterion: "no unresolved severity-4 friction item remains", required: true, status: "pending" },
      { id: "ACC-006", criterion: "allowed limitations were explicitly communicated", required: true, status: "pending" }
    ],
    decisionValues: [
      "rehearsal-accepted",
      "rehearsal-accepted-with-actions",
      "rehearsal-rejected"
    ]
  };

  const executionReadiness = {
    schemaVersion: "sodpub-pilot-rehearsal-execution-readiness-1.92.0",
    generatedAt: new Date().toISOString(),
    readyForRehearsalExecution: passed,
    decision: passed ? "pilot-rehearsal-execution-ready" : "pilot-rehearsal-execution-blocked",
    blockingReason: passed ? null : "pilot rehearsal decision record is missing or not ready",
    sourceDecision: decision?.decision ?? "missing",
    acceptanceCriteriaFromSource: decision?.acceptanceCriteria ?? [],
    allowedLimitations: decision?.allowedLimitations ?? [],
    recommendedNextStep: passed ? "conduct observed pilot rehearsal and fill observation workbook" : "rerun npm run research -- pilot:rehearsal-full"
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-rehearsal-session-brief.json"), JSON.stringify(sessionBrief, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-rehearsal-observation-workbook.json"), JSON.stringify(observationWorkbook, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-rehearsal-acceptance-worksheet.json"), JSON.stringify(acceptanceWorksheet, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-rehearsal-execution-readiness.json"), JSON.stringify(executionReadiness, null, 2), "utf-8");

  console.log(JSON.stringify(executionReadiness, null, 2));
  if (!passed) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
