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

const boolAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return false;
  return (obj as Record<string, unknown>)[key] === true;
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

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-operational-launch-package"));
  const governancePath = path.join(dataDir, "pilot-governance-handover-package", "pilot-governance-handover-package.json");
  const governanceDecisionPath = path.join(dataDir, "pilot-governance-handover-package", "pilot-governance-handover-package-decision.json");

  const governancePackage = await readJson<GenericReport>(governancePath);
  const governanceDecision = await readJson<GenericReport>(governanceDecisionPath);

  const readyForGovernanceHandover = boolAt(governanceDecision, "readyForGovernanceHandover");
  const governanceDashboard = typeof governancePackage?.governanceDashboard === "object" && governancePackage.governanceDashboard !== null ? governancePackage.governanceDashboard : {};
  const governanceRoles = Array.isArray(governancePackage?.governanceRoles) ? governancePackage.governanceRoles as Array<Record<string, unknown>> : [];
  const reviewCalendar = Array.isArray(governancePackage?.reviewCalendar) ? governancePackage.reviewCalendar as Array<Record<string, unknown>> : [];
  const runbook = Array.isArray(governancePackage?.runbook) ? governancePackage.runbook as Array<Record<string, unknown>> : [];
  const blockers = Array.isArray(governancePackage?.blockers) ? governancePackage.blockers.map(String) : [];
  const manualWorkRemaining = Array.isArray(governanceDecision?.manualWorkRemaining) ? governanceDecision.manualWorkRemaining.map(String) : [];
  const openIssues = Array.isArray(governanceDecision?.openIssues) ? governanceDecision.openIssues.map(String) : [];

  const title = textAt(governancePackage, "title") || "SODPUB Pilot Operational Launch";
  const version = textAt(governancePackage, "version") || "v1.111.0";

  const ownerAssignmentTemplate = governanceRoles.map((role, index) => ({
    id: `OWNER-${String(index + 1).padStart(3, "0")}`,
    role: textAt(role, "role"),
    responsibility: textAt(role, "responsibility"),
    requiredAssigneeFields: [
      "name",
      "email",
      "organizational unit",
      "backup owner",
      "handover date"
    ],
    status: textAt(role, "handoverStatus") === "needs-assignee" ? "needs-owner" : "owner-confirmation-needed"
  }));

  const launchChecklist = [
    { id: "LAUNCH-001", item: "Governance handover package is ready.", status: readyForGovernanceHandover ? "ready" : "blocked" },
    { id: "LAUNCH-002", item: "Governance roles are available for assignment.", status: ownerAssignmentTemplate.length >= 5 ? "ready" : "blocked" },
    { id: "LAUNCH-003", item: "Review calendar events are available.", status: reviewCalendar.length >= 5 ? "ready" : "blocked" },
    { id: "LAUNCH-004", item: "Runbook steps are available.", status: runbook.length >= 6 ? "ready" : "blocked" },
    { id: "LAUNCH-005", item: "Open issues are disclosed before launch.", status: "ready" },
    { id: "LAUNCH-006", item: "Named owner assignment remains manual work.", status: ownerAssignmentTemplate.some((owner) => owner.status === "needs-owner") ? "needs-manual-work" : "ready" },
    { id: "LAUNCH-007", item: "Calendar entries must be created manually or through an external scheduler.", status: "needs-manual-work" },
    { id: "LAUNCH-008", item: "First fixity verification must be scheduled after publication.", status: "needs-manual-work" }
  ];

  const launchAgenda = [
    { id: "AGENDA-001", topic: "Confirm release scope and non-certification boundary", durationMinutes: 10 },
    { id: "AGENDA-002", topic: "Assign governance owners and backups", durationMinutes: 20 },
    { id: "AGENDA-003", topic: "Review open stewardship issues and manual metadata work", durationMinutes: 20 },
    { id: "AGENDA-004", topic: "Confirm review calendar and fixity verification schedule", durationMinutes: 15 },
    { id: "AGENDA-005", topic: "Walk through operational runbook and escalation paths", durationMinutes: 20 },
    { id: "AGENDA-006", topic: "Agree next review date and action owners", durationMinutes: 10 }
  ];

  const firstNinetyDaysPlan = [
    { id: "DAY-030", window: "first 30 days", objective: "complete owner assignment, repository/DOI fields, and calendar setup" },
    { id: "DAY-060", window: "first 60 days", objective: "complete first link review, license review, and dependency/security advisory review" },
    { id: "DAY-090", window: "first 90 days", objective: "complete first stewardship review note and close or reclassify open issues" }
  ];

  const operationalStatus = {
    schemaVersion: "sodpub-pilot-operational-status-1.111.0",
    readyForGovernanceHandover,
    openIssues: openIssues.length,
    unresolvedBlockers: blockers.length,
    manualWorkRemaining: manualWorkRemaining.length,
    rolesNeedingAssignee: numberAt(governanceDashboard, "rolesNeedingAssignee"),
    reviewCalendarEvents: numberAt(governanceDashboard, "reviewCalendarEvents"),
    runbookSteps: runbook.length,
    launchChecklistItems: launchChecklist.length,
    firstNinetyDaysMilestones: firstNinetyDaysPlan.length
  };

  const blockedItems = launchChecklist.filter((item) => item.status === "blocked");
  const readyForOperationalLaunch = readyForGovernanceHandover && blockers.length === 0 && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-operational-launch-package-1.111.0",
    generatedAt: new Date().toISOString(),
    readyForOperationalLaunch,
    sourceGovernanceHandoverPackage: governancePath,
    sourceGovernanceHandoverDecision: governanceDecisionPath,
    title,
    version,
    operationalStatus,
    ownerAssignmentTemplate,
    launchChecklist,
    launchAgenda,
    firstNinetyDaysPlan,
    blockers,
    openIssues,
    manualWorkRemaining: [
      ...manualWorkRemaining,
      ...launchChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id)
    ],
    recommendedNextStep: readyForOperationalLaunch
      ? "run the operational launch meeting, assign owners, and create the first 90-day maintenance tasks"
      : "resolve governance handover blockers before operational launch"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-operational-launch-package-decision-1.111.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForOperationalLaunch ? "pilot-operational-launch-package-ready" : "pilot-operational-launch-package-blocked",
    readyForOperationalLaunch,
    blockedItems: blockedItems.map((item) => item.id),
    blockers,
    openIssues,
    manualWorkRemaining: packageReport.manualWorkRemaining,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const markdown = [
    "# SODPUB Pilot Operational Launch Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Readiness",
    "",
    `- Ready for operational launch: ${readyForOperationalLaunch}`,
    `- Open issues: ${openIssues.length}`,
    `- Manual work remaining: ${packageReport.manualWorkRemaining.length}`,
    `- Owner assignments needed: ${ownerAssignmentTemplate.filter((owner) => owner.status === "needs-owner").length}`,
    "",
    "## Operational status",
    "",
    `- Review calendar events: ${operationalStatus.reviewCalendarEvents ?? "n/a"}`,
    `- Runbook steps: ${operationalStatus.runbookSteps}`,
    `- First 90-day milestones: ${operationalStatus.firstNinetyDaysMilestones}`,
    "",
    "## Owner assignment template",
    "",
    ...ownerAssignmentTemplate.map((owner) => `- ${owner.id}: ${owner.role}; ${owner.responsibility}; ${owner.status}`),
    "",
    "## Launch agenda",
    "",
    ...launchAgenda.map((item) => `- ${item.id}: ${item.topic} (${item.durationMinutes} min)`),
    "",
    "## First 90 days",
    "",
    ...firstNinetyDaysPlan.map((item) => `- ${item.id}: ${item.window}; ${item.objective}`),
    "",
    "## Launch checklist",
    "",
    ...launchChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    "",
    "## Non-certification note",
    "",
    "This operational launch package supports stewardship of prototype evidence artifacts. It does not certify production connector behavior.",
    ""
  ].join("\n");

  const csvRows = [
    ["id", "category", "description", "statusOrDuration"],
    ...ownerAssignmentTemplate.map((owner) => [owner.id, "owner", `${owner.role}: ${owner.responsibility}`, owner.status]),
    ...launchAgenda.map((item) => [item.id, "agenda", item.topic, String(item.durationMinutes)]),
    ...firstNinetyDaysPlan.map((item) => [item.id, "90-day-plan", `${item.window}: ${item.objective}`, "planned"]),
    ...launchChecklist.map((item) => [item.id, "checklist", item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-operational-launch-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-operational-launch-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-operational-launch-package.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-operational-launch-register.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForOperationalLaunch) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
