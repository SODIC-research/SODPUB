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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-governance-handover-package"));
  const stewardshipPath = path.join(dataDir, "pilot-stewardship-review-package", "pilot-stewardship-review-package.json");
  const stewardshipDecisionPath = path.join(dataDir, "pilot-stewardship-review-package", "pilot-stewardship-review-package-decision.json");

  const stewardshipPackage = await readJson<GenericReport>(stewardshipPath);
  const stewardshipDecision = await readJson<GenericReport>(stewardshipDecisionPath);

  const readyForStewardshipReview = boolAt(stewardshipDecision, "readyForStewardshipReview");
  const reviewMetrics = typeof stewardshipPackage?.reviewMetrics === "object" && stewardshipPackage.reviewMetrics !== null ? stewardshipPackage.reviewMetrics : {};
  const issueRegister = Array.isArray(stewardshipPackage?.issueRegister) ? stewardshipPackage.issueRegister as Array<Record<string, unknown>> : [];
  const roleReview = Array.isArray(stewardshipPackage?.roleReview) ? stewardshipPackage.roleReview as Array<Record<string, unknown>> : [];
  const blockers = Array.isArray(stewardshipPackage?.blockers) ? stewardshipPackage.blockers.map(String) : [];
  const manualWorkRemaining = Array.isArray(stewardshipDecision?.manualWorkRemaining) ? stewardshipDecision.manualWorkRemaining.map(String) : [];

  const title = textAt(stewardshipPackage, "title") || "SODPUB Pilot Governance Handover";
  const version = textAt(stewardshipPackage, "version") || "v1.110.0";
  const openIssues = Array.isArray(stewardshipDecision?.openIssues) ? stewardshipDecision.openIssues.map(String) : [];

  const governanceRoles = roleReview.length ? roleReview.map((role, index) => ({
    id: `GOV-ROLE-${String(index + 1).padStart(3, "0")}`,
    role: textAt(role, "role"),
    responsibility: textAt(role, "responsibility"),
    handoverStatus: textAt(role, "status") === "needs-assignment" ? "needs-assignee" : "ready",
    requiredAction: textAt(role, "status") === "needs-assignment" ? "assign named owner or team" : "confirm owner"
  })) : [
    { id: "GOV-ROLE-001", role: "repository maintainer", responsibility: "release asset continuity and fixity", handoverStatus: "needs-assignee", requiredAction: "assign named owner or team" },
    { id: "GOV-ROLE-002", role: "software maintainer", responsibility: "dependency and security review", handoverStatus: "needs-assignee", requiredAction: "assign named owner or team" },
    { id: "GOV-ROLE-003", role: "data steward", responsibility: "DOI, repository, and access checks", handoverStatus: "needs-assignee", requiredAction: "assign named owner or team" },
    { id: "GOV-ROLE-004", role: "publication owner", responsibility: "license, attribution, and venue policy", handoverStatus: "needs-assignee", requiredAction: "assign named owner or team" },
    { id: "GOV-ROLE-005", role: "research lead", responsibility: "errata, limitations, and scientific interpretation", handoverStatus: "needs-assignee", requiredAction: "assign named owner or team" }
  ];

  const reviewCalendar = [
    { id: "CAL-001", event: "fixity verification", cadence: "annually", trigger: "after DOI/repository release anniversary" },
    { id: "CAL-002", event: "dependency and security review", cadence: "quarterly", trigger: "calendar quarter" },
    { id: "CAL-003", event: "repository and DOI link review", cadence: "annually", trigger: "release anniversary" },
    { id: "CAL-004", event: "license and attribution review", cadence: "before reuse", trigger: "new derivative release or paper reuse" },
    { id: "CAL-005", event: "stewardship review", cadence: "annually", trigger: "after maintenance checks complete" }
  ];

  const runbook = [
    { id: "RUN-001", step: "Open the release archive manifest and verify SHA-256 checksums for all present files." },
    { id: "RUN-002", step: "Check repository release URL, DOI URL, and access policy fields." },
    { id: "RUN-003", step: "Review open issues and manual metadata items from the stewardship review." },
    { id: "RUN-004", step: "Assign unresolved governance roles to named maintainers." },
    { id: "RUN-005", step: "Record errata, known limitations, or metadata fixes in a maintenance note." },
    { id: "RUN-006", step: "Escalate checksum mismatches, broken links, security advisories, or license ambiguity." }
  ];

  const governanceDashboard = {
    schemaVersion: "sodpub-pilot-governance-dashboard-1.110.0",
    readyForStewardshipReview,
    openIssues: openIssues.length,
    unresolvedBlockers: blockers.length,
    manualWorkRemaining: manualWorkRemaining.length,
    scheduledActivities: numberAt(reviewMetrics, "scheduledActivities"),
    escalationPolicies: numberAt(reviewMetrics, "escalationPolicies"),
    archivePresentFiles: numberAt(reviewMetrics, "archivePresentFiles"),
    archiveMissingFiles: numberAt(reviewMetrics, "archiveMissingFiles"),
    rolesNeedingAssignee: governanceRoles.filter((role) => role.handoverStatus === "needs-assignee").length,
    reviewCalendarEvents: reviewCalendar.length
  };

  const handoverChecklist = [
    { id: "HAND-001", item: "Stewardship review package is ready.", status: readyForStewardshipReview ? "ready" : "blocked" },
    { id: "HAND-002", item: "Governance role inventory is available.", status: governanceRoles.length >= 5 ? "ready" : "blocked" },
    { id: "HAND-003", item: "Review calendar is available.", status: reviewCalendar.length >= 5 ? "ready" : "blocked" },
    { id: "HAND-004", item: "Operational runbook is available.", status: runbook.length >= 6 ? "ready" : "blocked" },
    { id: "HAND-005", item: "Dashboard metrics are available.", status: "ready" },
    { id: "HAND-006", item: "Named owner assignment remains manual work.", status: governanceDashboard.rolesNeedingAssignee > 0 ? "needs-manual-work" : "ready" },
    { id: "HAND-007", item: "Calendar system integration remains manual work.", status: "needs-manual-work" },
    { id: "HAND-008", item: "Open stewardship issues must be reviewed manually.", status: openIssues.length > 0 ? "needs-manual-work" : "ready" }
  ];

  const blockedItems = handoverChecklist.filter((item) => item.status === "blocked");
  const readyForGovernanceHandover = readyForStewardshipReview && blockers.length === 0 && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-governance-handover-package-1.110.0",
    generatedAt: new Date().toISOString(),
    readyForGovernanceHandover,
    sourceStewardshipReviewPackage: stewardshipPath,
    sourceStewardshipReviewDecision: stewardshipDecisionPath,
    title,
    version,
    governanceDashboard,
    governanceRoles,
    reviewCalendar,
    runbook,
    handoverChecklist,
    issueRegister,
    blockers,
    manualWorkRemaining: [
      ...manualWorkRemaining,
      ...handoverChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id)
    ],
    recommendedNextStep: readyForGovernanceHandover
      ? "assign named owners, create review calendar entries, and run the first governance handover meeting"
      : "resolve stewardship blockers before governance handover"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-governance-handover-package-decision-1.110.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForGovernanceHandover ? "pilot-governance-handover-package-ready" : "pilot-governance-handover-package-blocked",
    readyForGovernanceHandover,
    blockedItems: blockedItems.map((item) => item.id),
    blockers,
    openIssues,
    manualWorkRemaining: packageReport.manualWorkRemaining,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const markdown = [
    "# SODPUB Pilot Governance Handover Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Readiness",
    "",
    `- Ready for governance handover: ${readyForGovernanceHandover}`,
    `- Open stewardship issues: ${openIssues.length}`,
    `- Roles needing assignee: ${governanceDashboard.rolesNeedingAssignee}`,
    `- Manual work remaining: ${packageReport.manualWorkRemaining.length}`,
    "",
    "## Governance dashboard",
    "",
    `- Scheduled activities: ${governanceDashboard.scheduledActivities ?? "n/a"}`,
    `- Escalation policies: ${governanceDashboard.escalationPolicies ?? "n/a"}`,
    `- Archive present files: ${governanceDashboard.archivePresentFiles ?? "n/a"}`,
    `- Archive missing files: ${governanceDashboard.archiveMissingFiles ?? "n/a"}`,
    "",
    "## Governance roles",
    "",
    ...governanceRoles.map((role) => `- ${role.id}: ${role.role}; ${role.responsibility}; ${role.handoverStatus}`),
    "",
    "## Review calendar",
    "",
    ...reviewCalendar.map((event) => `- ${event.id}: ${event.event}; cadence=${event.cadence}; trigger=${event.trigger}`),
    "",
    "## Runbook",
    "",
    ...runbook.map((step) => `- ${step.id}: ${step.step}`),
    "",
    "## Handover checklist",
    "",
    ...handoverChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    "",
    "## Non-certification note",
    "",
    "This governance handover package documents operational stewardship of prototype evidence artifacts. It does not certify production connector behavior.",
    ""
  ].join("\n");

  const csvRows = [
    ["id", "category", "description", "statusOrCadence"],
    ...governanceRoles.map((role) => [role.id, "role", `${role.role}: ${role.responsibility}`, role.handoverStatus]),
    ...reviewCalendar.map((event) => [event.id, "calendar", `${event.event}: ${event.trigger}`, event.cadence]),
    ...runbook.map((step) => [step.id, "runbook", step.step, "ready"]),
    ...handoverChecklist.map((item) => [item.id, "checklist", item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-governance-handover-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-governance-handover-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-governance-handover-package.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-governance-handover-register.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForGovernanceHandover) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
