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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-stewardship-review-package"));
  const maintenancePath = path.join(dataDir, "pilot-maintenance-package", "pilot-maintenance-package.json");
  const maintenanceDecisionPath = path.join(dataDir, "pilot-maintenance-package", "pilot-maintenance-package-decision.json");

  const maintenancePackage = await readJson<GenericReport>(maintenancePath);
  const maintenanceDecision = await readJson<GenericReport>(maintenanceDecisionPath);

  const readyForMaintenance = boolAt(maintenanceDecision, "readyForMaintenance");
  const maintenancePlan = typeof maintenancePackage?.maintenancePlan === "object" && maintenancePackage.maintenancePlan !== null ? maintenancePackage.maintenancePlan as Record<string, unknown> : {};
  const archiveSummary = typeof maintenancePackage?.archiveSummary === "object" && maintenancePackage.archiveSummary !== null ? maintenancePackage.archiveSummary : {};
  const blockers = Array.isArray(maintenancePackage?.blockers) ? maintenancePackage.blockers.map(String) : [];
  const manualWorkRemaining = Array.isArray(maintenanceDecision?.manualWorkRemaining) ? maintenanceDecision.manualWorkRemaining.map(String) : [];

  const title = textAt(maintenancePackage, "title") || "SODPUB Pilot Evidence Stewardship Review";
  const version = textAt(maintenancePackage, "version") || "v1.109.0";
  const scheduledActivities = Array.isArray(maintenancePlan.scheduledActivities) ? maintenancePlan.scheduledActivities as Array<Record<string, unknown>> : [];
  const escalationPolicy = Array.isArray(maintenancePlan.escalationPolicy) ? maintenancePlan.escalationPolicy as Array<Record<string, unknown>> : [];

  const reviewMetrics = {
    schemaVersion: "sodpub-pilot-stewardship-review-metrics-1.109.0",
    scheduledActivities: scheduledActivities.length,
    escalationPolicies: escalationPolicy.length,
    unresolvedBlockers: blockers.length,
    manualWorkRemaining: manualWorkRemaining.length,
    archivePresentFiles: numberAt(archiveSummary, "presentFiles"),
    archiveMissingFiles: numberAt(archiveSummary, "missingFiles"),
    archiveTotalSizeBytes: numberAt(archiveSummary, "totalSizeBytes")
  };

  const issueRegister = [
    {
      id: "ISSUE-001",
      type: "manual-metadata",
      severity: manualWorkRemaining.length > 0 ? "medium" : "none",
      status: manualWorkRemaining.length > 0 ? "open" : "closed",
      description: "Manual repository, DOI, license, maintainer, or calendar fields remain to be completed.",
      relatedItems: manualWorkRemaining
    },
    {
      id: "ISSUE-002",
      type: "blocker",
      severity: blockers.length > 0 ? "high" : "none",
      status: blockers.length > 0 ? "open" : "closed",
      description: "Maintenance or preservation blockers remain unresolved.",
      relatedItems: blockers
    },
    {
      id: "ISSUE-003",
      type: "archive-completeness",
      severity: (numberAt(archiveSummary, "missingFiles") ?? 0) > 0 ? "medium" : "none",
      status: (numberAt(archiveSummary, "missingFiles") ?? 0) > 0 ? "open" : "closed",
      description: "Archive missing-file count must be reviewed before the next public release.",
      relatedItems: [`missingFiles=${numberAt(archiveSummary, "missingFiles") ?? "n/a"}`]
    }
  ];

  const roleReview = [
    { role: "repository maintainer", responsibility: "fixity verification and release asset continuity", status: "needs-assignment" },
    { role: "software maintainer", responsibility: "dependency and security advisory review", status: "needs-assignment" },
    { role: "data steward", responsibility: "repository, DOI, and access link checks", status: "needs-assignment" },
    { role: "publication owner", responsibility: "license, attribution, and venue-policy checks", status: "needs-assignment" },
    { role: "research lead", responsibility: "errata, limitations, and scientific interpretation updates", status: "needs-assignment" }
  ];

  const reviewChecklist = [
    { id: "REVW-001", item: "Maintenance package is ready.", status: readyForMaintenance ? "ready" : "blocked" },
    { id: "REVW-002", item: "Maintenance activities are available for stewardship review.", status: scheduledActivities.length >= 5 ? "ready" : "blocked" },
    { id: "REVW-003", item: "Escalation policies are available for stewardship review.", status: escalationPolicy.length >= 4 ? "ready" : "blocked" },
    { id: "REVW-004", item: "Issue register is generated.", status: issueRegister.length >= 3 ? "ready" : "blocked" },
    { id: "REVW-005", item: "Role review is generated.", status: roleReview.length >= 5 ? "ready" : "blocked" },
    { id: "REVW-006", item: "Manual role assignment remains required.", status: "needs-manual-work" },
    { id: "REVW-007", item: "Calendar and tracking system integration remains required.", status: "needs-manual-work" }
  ];

  const openIssues = issueRegister.filter((issue) => issue.status === "open");
  const blockedItems = reviewChecklist.filter((item) => item.status === "blocked");
  const readyForStewardshipReview = readyForMaintenance && blockers.length === 0 && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-stewardship-review-package-1.109.0",
    generatedAt: new Date().toISOString(),
    readyForStewardshipReview,
    sourceMaintenancePackage: maintenancePath,
    sourceMaintenanceDecision: maintenanceDecisionPath,
    title,
    version,
    reviewMetrics,
    issueRegister,
    roleReview,
    reviewChecklist,
    blockers,
    manualWorkRemaining: [
      ...manualWorkRemaining,
      ...reviewChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id)
    ],
    recommendedNextStep: readyForStewardshipReview
      ? "assign stewardship roles, close manual metadata issues, and run the first scheduled review cycle"
      : "resolve maintenance blockers before stewardship review"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-stewardship-review-package-decision-1.109.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForStewardshipReview ? "pilot-stewardship-review-package-ready" : "pilot-stewardship-review-package-blocked",
    readyForStewardshipReview,
    openIssues: openIssues.map((issue) => issue.id),
    blockedItems: blockedItems.map((item) => item.id),
    blockers,
    manualWorkRemaining: packageReport.manualWorkRemaining,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const markdown = [
    "# SODPUB Pilot Stewardship Review Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Readiness",
    "",
    `- Ready for stewardship review: ${readyForStewardshipReview}`,
    `- Open issues: ${openIssues.length}`,
    `- Blocked checklist items: ${blockedItems.length}`,
    `- Manual work remaining: ${packageReport.manualWorkRemaining.length}`,
    "",
    "## Review metrics",
    "",
    `- Scheduled activities: ${reviewMetrics.scheduledActivities}`,
    `- Escalation policies: ${reviewMetrics.escalationPolicies}`,
    `- Archive present files: ${reviewMetrics.archivePresentFiles ?? "n/a"}`,
    `- Archive missing files: ${reviewMetrics.archiveMissingFiles ?? "n/a"}`,
    "",
    "## Issue register",
    "",
    ...issueRegister.map((issue) => `- ${issue.id}: ${issue.type}; severity=${issue.severity}; status=${issue.status}; ${issue.description}`),
    "",
    "## Role review",
    "",
    ...roleReview.map((role) => `- ${role.role}: ${role.responsibility} (${role.status})`),
    "",
    "## Review checklist",
    "",
    ...reviewChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    "",
    "## Non-certification note",
    "",
    "This stewardship review package documents management of prototype evidence artifacts. It does not certify production connector behavior.",
    ""
  ].join("\n");

  const csvRows = [
    ["id", "category", "description", "status"],
    ...issueRegister.map((issue) => [issue.id, issue.type, issue.description, issue.status]),
    ...roleReview.map((role, index) => [`ROLE-${String(index + 1).padStart(3, "0")}`, role.role, role.responsibility, role.status]),
    ...reviewChecklist.map((item) => [item.id, "checklist", item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-stewardship-review-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-stewardship-review-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-stewardship-review-package.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-stewardship-review-register.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForStewardshipReview) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
