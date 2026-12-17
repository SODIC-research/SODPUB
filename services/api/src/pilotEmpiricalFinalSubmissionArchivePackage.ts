import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

type GenericObject = Record<string, unknown>;

const readJson = async <T>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(filePath, "utf-8")) as T;
  } catch {
    return null;
  }
};

const readText = async (filePath: string): Promise<string | null> => {
  try {
    return await readFile(filePath, "utf-8");
  } catch {
    return null;
  }
};

const textAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return "";
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
};

const boolAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return false;
  return (obj as Record<string, unknown>)[key] === true;
};

const numberAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return null;
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const digestText = (text: string | null) => text === null ? null : createHash("sha256").update(text, "utf-8").digest("hex");

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-final-submission-archive-package"));

  const submissionPath = path.join(dataDir, "pilot-empirical-submission-readiness-package", "pilot-empirical-submission-readiness-package.json");
  const submissionDecisionPath = path.join(dataDir, "pilot-empirical-submission-readiness-package", "pilot-empirical-submission-readiness-package-decision.json");
  const titleAbstractPath = path.join(dataDir, "pilot-empirical-submission-readiness-package", "pilot-submission-title-abstract-keywords.md");
  const coverLetterPath = path.join(dataDir, "pilot-empirical-submission-readiness-package", "pilot-submission-cover-letter-draft.md");
  const readinessReportPath = path.join(dataDir, "pilot-empirical-submission-readiness-package", "pilot-submission-readiness-report.md");
  const artifactManifestPath = path.join(dataDir, "pilot-empirical-submission-readiness-package", "pilot-submission-artifact-manifest.csv");
  const submissionChecklistPath = path.join(dataDir, "pilot-empirical-submission-readiness-package", "pilot-submission-checklist.csv");
  const blindingChecklistPath = path.join(dataDir, "pilot-empirical-submission-readiness-package", "pilot-submission-blinding-checklist.csv");

  const submissionPackage = await readJson<GenericObject>(submissionPath);
  const submissionDecision = await readJson<GenericObject>(submissionDecisionPath);
  const titleAbstractText = await readText(titleAbstractPath);
  const coverLetterText = await readText(coverLetterPath);
  const readinessReportText = await readText(readinessReportPath);
  const artifactManifestText = await readText(artifactManifestPath);
  const submissionChecklistText = await readText(submissionChecklistPath);
  const blindingChecklistText = await readText(blindingChecklistPath);

  const submissionReady = textAt(submissionDecision, "decision") === "pilot-empirical-submission-readiness-package-ready" && boolAt(submissionDecision, "readyForSubmissionPreparation");
  const artifactManifestItems = numberAt(submissionDecision, "artifactManifestItems") ?? 0;
  const blindingChecks = numberAt(submissionDecision, "blindingChecks") ?? 0;
  const submissionRisks = numberAt(submissionDecision, "submissionRisks") ?? 0;

  const archiveFiles = [
    {
      id: "ARCHIVE-001",
      archivePath: "submission/pilot-submission-title-abstract-keywords.md",
      sourcePath: path.relative(dataDir, titleAbstractPath),
      purpose: "submission title, abstract, keywords, and contribution bullets",
      exists: titleAbstractText !== null,
      sha256: digestText(titleAbstractText)
    },
    {
      id: "ARCHIVE-002",
      archivePath: "submission/pilot-submission-cover-letter-draft.md",
      sourcePath: path.relative(dataDir, coverLetterPath),
      purpose: "cover letter draft",
      exists: coverLetterText !== null,
      sha256: digestText(coverLetterText)
    },
    {
      id: "ARCHIVE-003",
      archivePath: "submission/pilot-submission-readiness-report.md",
      sourcePath: path.relative(dataDir, readinessReportPath),
      purpose: "submission readiness report",
      exists: readinessReportText !== null,
      sha256: digestText(readinessReportText)
    },
    {
      id: "ARCHIVE-004",
      archivePath: "submission/pilot-submission-artifact-manifest.csv",
      sourcePath: path.relative(dataDir, artifactManifestPath),
      purpose: "submission artifact manifest",
      exists: artifactManifestText !== null,
      sha256: digestText(artifactManifestText)
    },
    {
      id: "ARCHIVE-005",
      archivePath: "submission/pilot-submission-checklist.csv",
      sourcePath: path.relative(dataDir, submissionChecklistPath),
      purpose: "submission checklist",
      exists: submissionChecklistText !== null,
      sha256: digestText(submissionChecklistText)
    },
    {
      id: "ARCHIVE-006",
      archivePath: "submission/pilot-submission-blinding-checklist.csv",
      sourcePath: path.relative(dataDir, blindingChecklistPath),
      purpose: "submission blinding checklist",
      exists: blindingChecklistText !== null,
      sha256: digestText(blindingChecklistText)
    }
  ];

  const portalMetadataPlan = {
    schemaVersion: "sodpub-pilot-empirical-final-submission-portal-metadata-1.123.0",
    title: textAt(typeof submissionPackage?.submissionMetadata === "object" ? submissionPackage.submissionMetadata : {}, "title") || "SODPUB: Workflow-Driven Evidence Generation for Auditable Open Data Publishing",
    shortTitle: textAt(typeof submissionPackage?.submissionMetadata === "object" ? submissionPackage.submissionMetadata : {}, "shortTitle") || "SODPUB Workflow Evidence",
    abstractSource: "pilot-submission-title-abstract-keywords.md",
    keywordsSource: "pilot-submission-title-abstract-keywords.md",
    coverLetterSource: "pilot-submission-cover-letter-draft.md",
    suggestedArtifactUploadClass: "supplementary materials with restricted raw data note",
    specialInstructions: [
      "Replace DOI and repository URL placeholders before final camera-ready submission when available.",
      "Use anonymized repository links for double-blind venues.",
      "Check empirical claims against actual executed study data before final upload."
    ]
  };

  const finalUploadChecklist = [
    { id: "UPLOAD-001", item: "Submission readiness package is ready.", status: submissionReady ? "ready" : "blocked" },
    { id: "UPLOAD-002", item: "Title, abstract, and keywords file exists.", status: titleAbstractText !== null ? "ready" : "blocked" },
    { id: "UPLOAD-003", item: "Cover letter draft exists.", status: coverLetterText !== null ? "ready" : "blocked" },
    { id: "UPLOAD-004", item: "Submission readiness report exists.", status: readinessReportText !== null ? "ready" : "blocked" },
    { id: "UPLOAD-005", item: "Artifact manifest exists.", status: artifactManifestText !== null && artifactManifestItems >= 5 ? "ready" : "blocked" },
    { id: "UPLOAD-006", item: "Submission checklist exists.", status: submissionChecklistText !== null ? "ready" : "blocked" },
    { id: "UPLOAD-007", item: "Blinding checklist exists.", status: blindingChecklistText !== null && blindingChecks >= 5 ? "ready" : "blocked" },
    { id: "UPLOAD-008", item: "Archive file inventory with checksums is generated.", status: archiveFiles.every((file) => file.exists && file.sha256 !== null) ? "ready" : "blocked" },
    { id: "UPLOAD-009", item: "Submission risk register has been propagated.", status: submissionRisks >= 5 ? "ready" : "blocked" },
    { id: "UPLOAD-010", item: "Final PDF or venue template output must be assembled manually.", status: "needs-manual-work" },
    { id: "UPLOAD-011", item: "Submission portal metadata must be pasted manually.", status: "needs-manual-work" },
    { id: "UPLOAD-012", item: "Double-blind and supplementary file metadata must be manually checked immediately before upload.", status: "needs-manual-work" },
    { id: "UPLOAD-013", item: "Final archive zip must be created by the submitter after venue-specific files are added.", status: "needs-manual-work" }
  ];

  const blockedItems = finalUploadChecklist.filter((item) => item.status === "blocked");
  const readyForFinalSubmissionArchive = submissionReady && blockedItems.length === 0;

  const archiveAssemblyPlan = [
    { id: "ASSEMBLE-001", step: "Create a clean submission directory.", output: "final-submission/" },
    { id: "ASSEMBLE-002", step: "Add the final manuscript PDF or venue template source.", output: "final-submission/manuscript/" },
    { id: "ASSEMBLE-003", step: "Add generated submission readiness materials.", output: "final-submission/submission/" },
    { id: "ASSEMBLE-004", step: "Add public supplementary materials and anonymized review links where required.", output: "final-submission/supplementary/" },
    { id: "ASSEMBLE-005", step: "Keep restricted raw data outside the public upload unless access has been approved.", output: "final-submission/restricted-not-uploaded/" },
    { id: "ASSEMBLE-006", step: "Verify checksums and final metadata before upload.", output: "final-submission/checksums/" }
  ];

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-1.123.0",
    generatedAt: new Date().toISOString(),
    readyForFinalSubmissionArchive,
    sourceSubmissionReadinessPackage: submissionPath,
    sourceSubmissionReadinessDecision: submissionDecisionPath,
    archiveFiles,
    archiveAssemblyPlan,
    portalMetadataPlan,
    finalUploadChecklist,
    submissionRiskSummary: {
      submissionRisks,
      sourceRecommendedNextStep: textAt(submissionPackage, "recommendedNextStep")
    },
    recommendedNextStep: readyForFinalSubmissionArchive
      ? "assemble the venue-specific final submission directory, add the final manuscript PDF, verify metadata, and create the final upload archive"
      : "complete submission readiness artifacts before assembling the final submission archive"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-final-submission-archive-package-decision-1.123.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForFinalSubmissionArchive ? "pilot-empirical-final-submission-archive-package-ready" : "pilot-empirical-final-submission-archive-package-blocked",
    readyForFinalSubmissionArchive,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: finalUploadChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    archiveFiles: archiveFiles.length,
    filesWithChecksums: archiveFiles.filter((file) => file.sha256 !== null).length,
    assemblySteps: archiveAssemblyPlan.length,
    uploadChecks: finalUploadChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const archiveReadme = [
    "# SODPUB Pilot Empirical Final Submission Archive",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Purpose",
    "",
    "This package describes the final submission archive structure. It does not replace venue-specific manuscript compilation or final portal upload.",
    "",
    "## Assembly plan",
    "",
    ...archiveAssemblyPlan.map((step) => `- ${step.id}: ${step.step} Output: ${step.output}`),
    "",
    "## Final manual gates",
    "",
    "- Add the final manuscript PDF or venue template source.",
    "- Verify double-blind requirements.",
    "- Replace DOI and repository URL placeholders when available.",
    "- Confirm supplementary material visibility.",
    "- Create the final upload archive after venue-specific files are added.",
    ""
  ].join("\n");

  const portalMd = [
    "# SODPUB Final Submission Portal Metadata",
    "",
    `Title: ${portalMetadataPlan.title}`,
    "",
    `Short title: ${portalMetadataPlan.shortTitle}`,
    "",
    `Abstract source: ${portalMetadataPlan.abstractSource}`,
    "",
    `Keywords source: ${portalMetadataPlan.keywordsSource}`,
    "",
    `Cover letter source: ${portalMetadataPlan.coverLetterSource}`,
    "",
    "## Special instructions",
    "",
    ...portalMetadataPlan.specialInstructions.map((instruction) => `- ${instruction}`),
    ""
  ].join("\n");

  const fileRows = [
    ["id", "archivePath", "sourcePath", "purpose", "exists", "sha256"],
    ...archiveFiles.map((file) => [file.id, file.archivePath, file.sourcePath, file.purpose, String(file.exists), file.sha256 ?? ""])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...finalUploadChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-final-submission-archive-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-final-submission-archive-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-final-submission-archive-readme.md"), archiveReadme, "utf-8");
  await writeFile(path.join(outputDir, "pilot-final-submission-portal-metadata.md"), portalMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-final-submission-file-inventory.csv"), fileRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-final-upload-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForFinalSubmissionArchive) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
