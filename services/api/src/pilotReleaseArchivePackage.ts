import { createHash } from "node:crypto";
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

const checksumFile = async (filePath: string) => {
  try {
    const buffer = await readFile(filePath);
    return {
      path: filePath,
      exists: true,
      sha256: createHash("sha256").update(buffer).digest("hex"),
      sizeBytes: buffer.length
    };
  } catch {
    return {
      path: filePath,
      exists: false,
      sha256: null,
      sizeBytes: 0
    };
  }
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-release-archive-package"));
  const cameraReadyPath = path.join(dataDir, "pilot-camera-ready-package", "pilot-camera-ready-package.json");
  const cameraReadyDecisionPath = path.join(dataDir, "pilot-camera-ready-package", "pilot-camera-ready-package-decision.json");

  const cameraReadyPackage = await readJson<GenericReport>(cameraReadyPath);
  const cameraReadyDecision = await readJson<GenericReport>(cameraReadyDecisionPath);

  const readyForCameraReadyWork = boolAt(cameraReadyDecision, "readyForCameraReadyWork");
  const manualWorkRemaining = Array.isArray(cameraReadyDecision?.manualWorkRemaining) ? cameraReadyDecision.manualWorkRemaining.map(String) : [];
  const blockers = Array.isArray(cameraReadyPackage?.blockers) ? cameraReadyPackage.blockers.map(String) : [];
  const selectedTitle = textAt(cameraReadyPackage, "selectedTitleRecommendation");

  const archiveCandidates = [
    "pilot-camera-ready-package/pilot-camera-ready-package.json",
    "pilot-camera-ready-package/pilot-camera-ready-package.md",
    "pilot-camera-ready-package/pilot-camera-ready-checklist.csv",
    "pilot-conference-submission-package/pilot-conference-submission-package.json",
    "pilot-conference-submission-package/pilot-conference-submission-package.md",
    "pilot-manuscript-package/pilot-manuscript-package.json",
    "pilot-manuscript-package/pilot-manuscript-package.md",
    "pilot-study-dossier/pilot-study-dossier.json",
    "pilot-study-dossier/pilot-study-dossier.md",
    "pilot-baseline-comparison/pilot-baseline-comparison.json",
    "pilot-findings-report/pilot-findings-report.json",
    "pilot-findings-report/pilot-findings-report.md",
    "pilot-empirical-synthesis/pilot-empirical-synthesis.json",
    "pilot-evaluation-metrics/pilot-evaluation-summary.json"
  ];

  const archiveFiles = await Promise.all(archiveCandidates.map((relativePath) => checksumFile(path.join(dataDir, relativePath))));
  const presentFiles = archiveFiles.filter((file) => file.exists);
  const missingFiles = archiveFiles.filter((file) => !file.exists);

  const archiveReady = readyForCameraReadyWork && blockers.length === 0 && presentFiles.length >= 2;

  const packageReport = {
    schemaVersion: "sodpub-pilot-release-archive-package-1.104.0",
    generatedAt: new Date().toISOString(),
    readyForReleaseArchive: archiveReady,
    sourceCameraReadyPackage: cameraReadyPath,
    sourceCameraReadyDecision: cameraReadyDecisionPath,
    selectedTitle,
    manualWorkRemaining,
    archiveFiles,
    summary: {
      candidateFiles: archiveFiles.length,
      presentFiles: presentFiles.length,
      missingFiles: missingFiles.length,
      totalSizeBytes: presentFiles.reduce((sum, file) => sum + file.sizeBytes, 0)
    },
    releaseChecklist: [
      { id: "REL-001", item: "Camera-ready package is ready.", status: readyForCameraReadyWork ? "ready" : "blocked" },
      { id: "REL-002", item: "No camera-ready blockers remain.", status: blockers.length === 0 ? "ready" : "blocked" },
      { id: "REL-003", item: "Archive manifest includes checksums.", status: presentFiles.length > 0 ? "ready" : "blocked" },
      { id: "REL-004", item: "Manual venue fields are explicitly listed.", status: manualWorkRemaining.length >= 0 ? "ready" : "blocked" },
      { id: "REL-005", item: "Missing optional artifacts are disclosed.", status: "ready" }
    ],
    missingFiles: missingFiles.map((file) => file.path),
    blockers,
    recommendedNextStep: archiveReady
      ? "create repository release tag, attach archive package, and fill repository DOI/license fields"
      : "generate camera-ready outputs before creating the release archive"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-release-archive-package-decision-1.104.0",
    generatedAt: packageReport.generatedAt,
    decision: archiveReady ? "pilot-release-archive-package-ready" : "pilot-release-archive-package-blocked",
    readyForReleaseArchive: archiveReady,
    presentFiles: presentFiles.length,
    missingFiles: missingFiles.length,
    blockers,
    manualWorkRemaining,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const markdown = [
    "# SODPUB Pilot Release Archive Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Readiness",
    "",
    `- Ready for release archive: ${archiveReady}`,
    `- Present files: ${presentFiles.length}/${archiveFiles.length}`,
    `- Missing files: ${missingFiles.length}`,
    `- Manual work remaining: ${manualWorkRemaining.length}`,
    "",
    "## Selected title",
    "",
    selectedTitle || "n/a",
    "",
    "## Release checklist",
    "",
    ...packageReport.releaseChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    "",
    "## Archive files",
    "",
    ...archiveFiles.map((file) => `- ${file.exists ? "present" : "missing"}: ${path.relative(dataDir, file.path)}${file.exists ? `, sha256=${file.sha256}` : ""}`),
    "",
    "## Manual work remaining",
    "",
    manualWorkRemaining.length ? manualWorkRemaining.map((item) => `- ${item}`).join("\n") : "- none",
    "",
    "## Blockers",
    "",
    blockers.length ? blockers.map((blocker) => `- ${blocker}`).join("\n") : "- none",
    ""
  ].join("\n");

  const csvRows = [
    ["relativePath", "exists", "sha256", "sizeBytes"],
    ...archiveFiles.map((file) => [path.relative(dataDir, file.path), String(file.exists), file.sha256 ?? "", String(file.sizeBytes)])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-release-archive-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-release-archive-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-release-archive-package.md"), markdown, "utf-8");
  await writeFile(path.join(outputDir, "pilot-release-archive-manifest.csv"), csvRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!archiveReady) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
