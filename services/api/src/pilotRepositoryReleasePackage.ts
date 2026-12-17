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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-repository-release-package"));
  const archivePath = path.join(dataDir, "pilot-release-archive-package", "pilot-release-archive-package.json");
  const archiveDecisionPath = path.join(dataDir, "pilot-release-archive-package", "pilot-release-archive-package-decision.json");

  const archivePackage = await readJson<GenericReport>(archivePath);
  const archiveDecision = await readJson<GenericReport>(archiveDecisionPath);

  const readyForReleaseArchive = boolAt(archiveDecision, "readyForReleaseArchive");
  const selectedTitle = textAt(archivePackage, "selectedTitle");
  const summary = typeof archivePackage?.summary === "object" && archivePackage.summary !== null ? archivePackage.summary : {};
  const manualWorkRemaining = Array.isArray(archiveDecision?.manualWorkRemaining) ? archiveDecision.manualWorkRemaining.map(String) : [];
  const blockers = Array.isArray(archivePackage?.blockers) ? archivePackage.blockers.map(String) : [];

  const releaseTag = "v1.105.0";
  const releaseName = selectedTitle || "SODPUB Pilot Evidence and Release Archive";
  const presentFiles = numberAt(archiveDecision, "presentFiles") ?? numberAt(summary, "presentFiles");
  const missingFiles = numberAt(archiveDecision, "missingFiles") ?? numberAt(summary, "missingFiles");
  const totalSizeBytes = numberAt(summary, "totalSizeBytes");

  const repositoryMetadata = {
    schemaVersion: "sodpub-repository-release-metadata-1.105.0",
    releaseTag,
    releaseName,
    releaseType: "prototype-pilot-evidence-release",
    recommendedVisibility: "public after paper submission policy allows publication",
    licenseFieldsToConfirm: [
      "source code license",
      "data artifact license",
      "documentation license",
      "third-party dependency notices"
    ],
    repositoryTopics: [
      "open-data",
      "open-government-data",
      "workflow",
      "evidence-package",
      "metadata-quality",
      "reproducibility"
    ]
  };

  const citationMetadata = {
    schemaVersion: "sodpub-citation-metadata-1.105.0",
    title: releaseName,
    version: releaseTag,
    artifactType: "software and pilot evidence package",
    authorsToFill: [
      "author names",
      "affiliations",
      "ORCID identifiers if available"
    ],
    fieldsToFill: [
      "repository URL",
      "DOI",
      "publication venue",
      "release date",
      "license"
    ]
  };

  const zenodoMetadata = {
    schemaVersion: "sodpub-zenodo-metadata-1.105.0",
    uploadType: "software",
    accessRight: "open",
    version: releaseTag,
    title: releaseName,
    keywords: repositoryMetadata.repositoryTopics,
    relatedIdentifiersToFill: [
      "paper DOI",
      "GitHub repository URL",
      "GitHub release URL"
    ],
    communitiesToConsider: [
      "open science",
      "research software engineering",
      "semantic web",
      "open government data"
    ]
  };

  const releaseChecklist = [
    { id: "RREL-001", item: "Repository release tag is selected.", status: releaseTag ? "ready" : "blocked" },
    { id: "RREL-002", item: "Release archive package is ready.", status: readyForReleaseArchive ? "ready" : "blocked" },
    { id: "RREL-003", item: "Archive file manifest is available.", status: (presentFiles ?? 0) > 0 ? "ready" : "blocked" },
    { id: "RREL-004", item: "Missing files are disclosed.", status: missingFiles !== null ? "ready" : "blocked" },
    { id: "RREL-005", item: "Citation metadata fields are listed.", status: "ready" },
    { id: "RREL-006", item: "Zenodo metadata fields are listed.", status: "ready" },
    { id: "RREL-007", item: "Repository URL and DOI must be filled manually.", status: "needs-manual-work" },
    { id: "RREL-008", item: "License fields must be confirmed manually.", status: "needs-manual-work" }
  ];

  const blockedItems = releaseChecklist.filter((item) => item.status === "blocked");
  const readyForRepositoryRelease = readyForReleaseArchive && blockers.length === 0 && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-repository-release-package-1.105.0",
    generatedAt: new Date().toISOString(),
    readyForRepositoryRelease,
    sourceReleaseArchivePackage: archivePath,
    sourceReleaseArchiveDecision: archiveDecisionPath,
    repositoryMetadata,
    citationMetadata,
    zenodoMetadata,
    releaseChecklist,
    archiveSummary: {
      presentFiles,
      missingFiles,
      totalSizeBytes
    },
    blockers,
    manualWorkRemaining: [
      ...manualWorkRemaining,
      ...releaseChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id)
    ],
    recommendedNextStep: readyForRepositoryRelease
      ? "create the repository release, attach the archive manifest, and fill repository URL, DOI, and license metadata"
      : "resolve release archive blockers before repository release preparation"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-repository-release-package-decision-1.105.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForRepositoryRelease ? "pilot-repository-release-package-ready" : "pilot-repository-release-package-blocked",
    readyForRepositoryRelease,
    blockedItems: blockedItems.map((item) => item.id),
    blockers,
    manualWorkRemaining: packageReport.manualWorkRemaining,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const releaseNotes = [
    `# ${releaseName}`,
    "",
    `Release tag: ${releaseTag}`,
    "",
    "## Release scope",
    "",
    "This release packages the SODPUB prototype pilot evidence chain, camera-ready preparation artifacts, and archive manifest for reproducible review.",
    "",
    "## Archive summary",
    "",
    `- Present files: ${presentFiles ?? "n/a"}`,
    `- Missing files: ${missingFiles ?? "n/a"}`,
    `- Total archive size: ${totalSizeBytes ?? "n/a"} bytes`,
    "",
    "## Included artifact groups",
    "",
    "- Camera-ready package",
    "- Conference submission package",
    "- Manuscript package",
    "- Study dossier",
    "- Baseline comparison",
    "- Findings report",
    "- Empirical synthesis",
    "- Evaluation metrics",
    "",
    "## Citation metadata fields to fill",
    "",
    ...citationMetadata.fieldsToFill.map((field) => `- ${field}`),
    "",
    "## Repository release checklist",
    "",
    ...releaseChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    "",
    "## Non-certification note",
    "",
    "This release documents prototype execution and pilot evidence generation. It does not certify production connector behavior.",
    ""
  ].join("\n");

  const csvRows = [
    ["id", "item", "status"],
    ...releaseChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-repository-release-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-repository-release-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-repository-release-notes.md"), releaseNotes, "utf-8");
  await writeFile(path.join(outputDir, "pilot-repository-release-checklist.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForRepositoryRelease) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
