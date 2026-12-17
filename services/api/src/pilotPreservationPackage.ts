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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-preservation-package"));
  const doiPath = path.join(dataDir, "pilot-doi-deposit-package", "pilot-doi-deposit-package.json");
  const doiDecisionPath = path.join(dataDir, "pilot-doi-deposit-package", "pilot-doi-deposit-package-decision.json");

  const doiPackage = await readJson<GenericReport>(doiPath);
  const doiDecision = await readJson<GenericReport>(doiDecisionPath);

  const readyForDoiDeposit = boolAt(doiDecision, "readyForDoiDeposit");
  const depositMetadata = typeof doiPackage?.depositMetadata === "object" && doiPackage.depositMetadata !== null ? doiPackage.depositMetadata : {};
  const archiveSummary = typeof doiPackage?.archiveSummary === "object" && doiPackage.archiveSummary !== null ? doiPackage.archiveSummary : {};
  const blockers = Array.isArray(doiPackage?.blockers) ? doiPackage.blockers.map(String) : [];
  const manualWorkRemaining = Array.isArray(doiDecision?.manualWorkRemaining) ? doiDecision.manualWorkRemaining.map(String) : [];

  const title = textAt(depositMetadata, "title") || "SODPUB Pilot Evidence Preservation Package";
  const version = textAt(depositMetadata, "version") || "v1.107.0";
  const presentFiles = numberAt(archiveSummary, "presentFiles");
  const missingFiles = numberAt(archiveSummary, "missingFiles");

  const fairChecklist = [
    { id: "FAIR-F1", dimension: "findable", item: "Persistent identifier fields are prepared.", status: readyForDoiDeposit ? "ready" : "blocked" },
    { id: "FAIR-F2", dimension: "findable", item: "Descriptive title, version, keywords, and artifact type are available.", status: title && version ? "ready" : "blocked" },
    { id: "FAIR-A1", dimension: "accessible", item: "Access right is specified for deposit metadata.", status: textAt(depositMetadata, "accessRight") ? "ready" : "blocked" },
    { id: "FAIR-I1", dimension: "interoperable", item: "JSON, CSV, and Markdown artifacts are preserved as open, machine-readable or human-readable formats.", status: "ready" },
    { id: "FAIR-R1", dimension: "reusable", item: "License fields and creator metadata are identified for manual completion.", status: manualWorkRemaining.length >= 0 ? "needs-manual-work" : "blocked" },
    { id: "FAIR-R2", dimension: "reusable", item: "Non-certification and prototype limitation language is preserved.", status: "ready" }
  ];

  const preservationPlan = {
    schemaVersion: "sodpub-pilot-preservation-plan-1.107.0",
    retentionTarget: "long-term research artifact preservation",
    recommendedLocations: [
      "GitHub release",
      "Zenodo deposit",
      "institutional repository",
      "project backup storage"
    ],
    fixityPolicy: {
      checksumAlgorithm: "sha256",
      verificationFrequency: "before submission, after repository release, after DOI deposit, and annually"
    },
    formatPolicy: {
      preferredFormats: ["JSON", "CSV", "Markdown", "TypeScript source", "package-lock.json"],
      migrationTrigger: "format becomes unsupported by common open-source tooling"
    },
    accessPolicy: {
      defaultAccess: textAt(depositMetadata, "accessRight") || "open",
      embargoCheck: "verify venue anonymity and publication policy before public release"
    }
  };

  const preservationChecklist = [
    { id: "PRES-001", item: "DOI deposit package is ready.", status: readyForDoiDeposit ? "ready" : "blocked" },
    { id: "PRES-002", item: "Archive summary is available.", status: presentFiles !== null ? "ready" : "blocked" },
    { id: "PRES-003", item: "Missing files are disclosed.", status: missingFiles !== null ? "ready" : "blocked" },
    { id: "PRES-004", item: "FAIR checklist is generated.", status: fairChecklist.length >= 6 ? "ready" : "blocked" },
    { id: "PRES-005", item: "Fixity policy is defined.", status: "ready" },
    { id: "PRES-006", item: "Retention and access policies are defined.", status: "ready" },
    { id: "PRES-007", item: "Repository, DOI, license, and creator fields remain manual completion items.", status: "needs-manual-work" }
  ];

  const blockedItems = preservationChecklist.filter((item) => item.status === "blocked");
  const fairBlockedItems = fairChecklist.filter((item) => item.status === "blocked");
  const readyForLongTermPreservation = readyForDoiDeposit && blockers.length === 0 && blockedItems.length === 0 && fairBlockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-preservation-package-1.107.0",
    generatedAt: new Date().toISOString(),
    readyForLongTermPreservation,
    sourceDoiDepositPackage: doiPath,
    sourceDoiDepositDecision: doiDecisionPath,
    title,
    version,
    archiveSummary: {
      presentFiles,
      missingFiles,
      totalSizeBytes: numberAt(archiveSummary, "totalSizeBytes")
    },
    fairChecklist,
    preservationPlan,
    preservationChecklist,
    blockers,
    manualWorkRemaining: [
      ...manualWorkRemaining,
      ...preservationChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
      ...fairChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id)
    ],
    recommendedNextStep: readyForLongTermPreservation
      ? "complete manual metadata fields, publish the repository release, deposit the archive, and schedule fixity verification"
      : "resolve DOI deposit or preservation blockers before long-term preservation"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-preservation-package-decision-1.107.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForLongTermPreservation ? "pilot-preservation-package-ready" : "pilot-preservation-package-blocked",
    readyForLongTermPreservation,
    blockedItems: [...blockedItems.map((item) => item.id), ...fairBlockedItems.map((item) => item.id)],
    blockers,
    manualWorkRemaining: packageReport.manualWorkRemaining,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const markdown = [
    "# SODPUB Pilot Preservation Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Readiness",
    "",
    `- Ready for long-term preservation: ${readyForLongTermPreservation}`,
    `- Blocked items: ${decision.blockedItems.length}`,
    `- Manual work remaining: ${packageReport.manualWorkRemaining.length}`,
    "",
    "## Artifact identity",
    "",
    `- Title: ${title}`,
    `- Version: ${version}`,
    `- Present files: ${presentFiles ?? "n/a"}`,
    `- Missing files: ${missingFiles ?? "n/a"}`,
    "",
    "## FAIR checklist",
    "",
    ...fairChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    "",
    "## Preservation checklist",
    "",
    ...preservationChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    "",
    "## Preservation plan",
    "",
    `- Retention target: ${preservationPlan.retentionTarget}`,
    `- Checksum algorithm: ${preservationPlan.fixityPolicy.checksumAlgorithm}`,
    `- Verification frequency: ${preservationPlan.fixityPolicy.verificationFrequency}`,
    `- Default access: ${preservationPlan.accessPolicy.defaultAccess}`,
    "",
    "## Non-certification note",
    "",
    "This preservation package documents prototype execution and pilot evidence generation. It does not certify production connector behavior.",
    ""
  ].join("\n");

  const csvRows = [
    ["id", "dimension", "item", "status"],
    ...fairChecklist.map((item) => [item.id, item.dimension, item.item, item.status]),
    ...preservationChecklist.map((item) => [item.id, "preservation", item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-preservation-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-preservation-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-preservation-package.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-preservation-checklist.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForLongTermPreservation) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
