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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-maintenance-package"));
  const preservationPath = path.join(dataDir, "pilot-preservation-package", "pilot-preservation-package.json");
  const preservationDecisionPath = path.join(dataDir, "pilot-preservation-package", "pilot-preservation-package-decision.json");

  const preservationPackage = await readJson<GenericReport>(preservationPath);
  const preservationDecision = await readJson<GenericReport>(preservationDecisionPath);

  const readyForLongTermPreservation = boolAt(preservationDecision, "readyForLongTermPreservation");
  const preservationPlan = typeof preservationPackage?.preservationPlan === "object" && preservationPackage.preservationPlan !== null ? preservationPackage.preservationPlan as Record<string, unknown> : {};
  const archiveSummary = typeof preservationPackage?.archiveSummary === "object" && preservationPackage.archiveSummary !== null ? preservationPackage.archiveSummary : {};
  const blockers = Array.isArray(preservationPackage?.blockers) ? preservationPackage.blockers.map(String) : [];
  const manualWorkRemaining = Array.isArray(preservationDecision?.manualWorkRemaining) ? preservationDecision.manualWorkRemaining.map(String) : [];

  const title = textAt(preservationPackage, "title") || "SODPUB Pilot Evidence Maintenance Package";
  const version = textAt(preservationPackage, "version") || "v1.108.0";
  const presentFiles = numberAt(archiveSummary, "presentFiles");
  const missingFiles = numberAt(archiveSummary, "missingFiles");
  const fixityPolicy = typeof preservationPlan.fixityPolicy === "object" && preservationPlan.fixityPolicy !== null ? preservationPlan.fixityPolicy as Record<string, unknown> : {};
  const accessPolicy = typeof preservationPlan.accessPolicy === "object" && preservationPlan.accessPolicy !== null ? preservationPlan.accessPolicy as Record<string, unknown> : {};

  const maintenancePlan = {
    schemaVersion: "sodpub-pilot-maintenance-plan-1.108.0",
    maintenanceScope: "post-release pilot evidence package maintenance",
    artifactTitle: title,
    artifactVersion: version,
    scheduledActivities: [
      { id: "MAINT-001", activity: "verify SHA-256 fixity for archived artifacts", cadence: "annually", ownerRole: "repository maintainer" },
      { id: "MAINT-002", activity: "review dependency and security advisories", cadence: "quarterly", ownerRole: "software maintainer" },
      { id: "MAINT-003", activity: "check repository, DOI, and access links", cadence: "annually", ownerRole: "data steward" },
      { id: "MAINT-004", activity: "review license and attribution metadata", cadence: "before each reuse or derivative release", ownerRole: "publication owner" },
      { id: "MAINT-005", activity: "record errata or known limitations", cadence: "when discovered", ownerRole: "research lead" }
    ],
    fixityPolicy: {
      checksumAlgorithm: textAt(fixityPolicy, "checksumAlgorithm") || "sha256",
      verificationFrequency: textAt(fixityPolicy, "verificationFrequency") || "annually"
    },
    accessPolicy: {
      defaultAccess: textAt(accessPolicy, "defaultAccess") || "open",
      embargoCheck: textAt(accessPolicy, "embargoCheck") || "verify venue policy before public release"
    },
    escalationPolicy: [
      { condition: "checksum mismatch", action: "freeze release assets, restore from trusted backup, document incident" },
      { condition: "broken DOI or repository link", action: "update metadata, add redirect information, document fix" },
      { condition: "security advisory affects executable code", action: "create patched maintenance release or disclose non-executable archival status" },
      { condition: "license or reuse ambiguity", action: "pause reuse recommendation until license is clarified" }
    ]
  };

  const maintenanceChecklist = [
    { id: "MNT-001", item: "Preservation package is ready.", status: readyForLongTermPreservation ? "ready" : "blocked" },
    { id: "MNT-002", item: "Archive summary has present-file count.", status: presentFiles !== null ? "ready" : "blocked" },
    { id: "MNT-003", item: "Missing-file count is disclosed.", status: missingFiles !== null ? "ready" : "blocked" },
    { id: "MNT-004", item: "Fixity verification policy is available.", status: maintenancePlan.fixityPolicy.checksumAlgorithm ? "ready" : "blocked" },
    { id: "MNT-005", item: "Access policy is available.", status: maintenancePlan.accessPolicy.defaultAccess ? "ready" : "blocked" },
    { id: "MNT-006", item: "Maintenance activities are scheduled.", status: maintenancePlan.scheduledActivities.length >= 5 ? "ready" : "blocked" },
    { id: "MNT-007", item: "Escalation policy is defined.", status: maintenancePlan.escalationPolicy.length >= 4 ? "ready" : "blocked" },
    { id: "MNT-008", item: "Maintainer names, repository URLs, DOI URLs, and calendar reminders remain manual completion items.", status: "needs-manual-work" }
  ];

  const blockedItems = maintenanceChecklist.filter((item) => item.status === "blocked");
  const readyForMaintenance = readyForLongTermPreservation && blockers.length === 0 && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-maintenance-package-1.108.0",
    generatedAt: new Date().toISOString(),
    readyForMaintenance,
    sourcePreservationPackage: preservationPath,
    sourcePreservationDecision: preservationDecisionPath,
    title,
    version,
    archiveSummary: {
      presentFiles,
      missingFiles,
      totalSizeBytes: numberAt(archiveSummary, "totalSizeBytes")
    },
    maintenancePlan,
    maintenanceChecklist,
    blockers,
    manualWorkRemaining: [
      ...manualWorkRemaining,
      ...maintenanceChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id)
    ],
    recommendedNextStep: readyForMaintenance
      ? "assign maintainer roles, create calendar reminders, and run the first fixity verification after release"
      : "resolve preservation blockers before maintenance planning"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-maintenance-package-decision-1.108.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForMaintenance ? "pilot-maintenance-package-ready" : "pilot-maintenance-package-blocked",
    readyForMaintenance,
    blockedItems: blockedItems.map((item) => item.id),
    blockers,
    manualWorkRemaining: packageReport.manualWorkRemaining,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const markdown = [
    "# SODPUB Pilot Maintenance Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Readiness",
    "",
    `- Ready for maintenance: ${readyForMaintenance}`,
    `- Blocked items: ${blockedItems.length}`,
    `- Manual work remaining: ${packageReport.manualWorkRemaining.length}`,
    "",
    "## Artifact identity",
    "",
    `- Title: ${title}`,
    `- Version: ${version}`,
    `- Present files: ${presentFiles ?? "n/a"}`,
    `- Missing files: ${missingFiles ?? "n/a"}`,
    "",
    "## Scheduled maintenance activities",
    "",
    ...maintenancePlan.scheduledActivities.map((item) => `- ${item.id}: ${item.activity}; cadence=${item.cadence}; owner=${item.ownerRole}`),
    "",
    "## Escalation policy",
    "",
    ...maintenancePlan.escalationPolicy.map((item) => `- ${item.condition}: ${item.action}`),
    "",
    "## Maintenance checklist",
    "",
    ...maintenanceChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    "",
    "## Non-certification note",
    "",
    "This maintenance package documents stewardship of prototype evidence artifacts. It does not certify production connector behavior.",
    ""
  ].join("\n");

  const csvRows = [
    ["id", "activityOrItem", "cadenceOrStatus", "ownerRole"],
    ...maintenancePlan.scheduledActivities.map((item) => [item.id, item.activity, item.cadence, item.ownerRole]),
    ...maintenanceChecklist.map((item) => [item.id, item.item, item.status, ""])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-maintenance-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-maintenance-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-maintenance-package.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-maintenance-schedule.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForMaintenance) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
