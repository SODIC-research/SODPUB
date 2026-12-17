import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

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

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-review-response-package"));

  const archivePath = path.join(dataDir, "pilot-empirical-final-submission-archive-package", "pilot-empirical-final-submission-archive-package.json");
  const archiveDecisionPath = path.join(dataDir, "pilot-empirical-final-submission-archive-package", "pilot-empirical-final-submission-archive-package-decision.json");
  const archiveReadmePath = path.join(dataDir, "pilot-empirical-final-submission-archive-package", "pilot-final-submission-archive-readme.md");
  const portalMetadataPath = path.join(dataDir, "pilot-empirical-final-submission-archive-package", "pilot-final-submission-portal-metadata.md");
  const fileInventoryPath = path.join(dataDir, "pilot-empirical-final-submission-archive-package", "pilot-final-submission-file-inventory.csv");
  const uploadChecklistPath = path.join(dataDir, "pilot-empirical-final-submission-archive-package", "pilot-final-upload-checklist.csv");

  const archivePackage = await readJson<GenericObject>(archivePath);
  const archiveDecision = await readJson<GenericObject>(archiveDecisionPath);
  const archiveReadme = await readText(archiveReadmePath);
  const portalMetadata = await readText(portalMetadataPath);
  const fileInventory = await readText(fileInventoryPath);
  const uploadChecklist = await readText(uploadChecklistPath);

  const archiveReady = textAt(archiveDecision, "decision") === "pilot-empirical-final-submission-archive-package-ready" && boolAt(archiveDecision, "readyForFinalSubmissionArchive");
  const archiveFiles = numberAt(archiveDecision, "archiveFiles") ?? 0;
  const filesWithChecksums = numberAt(archiveDecision, "filesWithChecksums") ?? 0;
  const uploadChecks = numberAt(archiveDecision, "uploadChecks") ?? 0;
  const portalTitle = textAt(typeof archivePackage?.portalMetadataPlan === "object" ? archivePackage.portalMetadataPlan : {}, "title") || "SODPUB: Workflow-Driven Evidence Generation for Auditable Open Data Publishing";

  const reviewerCommentMatrix = [
    {
      id: "REV-PLACEHOLDER-001",
      reviewer: "Reviewer 1",
      commentType: "major",
      commentSummary: "Paste actual reviewer comment here.",
      manuscriptArea: "to be classified after reviews arrive",
      responseStrategy: "Acknowledge, explain the revision, cite exact manuscript changes, and avoid overstating new claims.",
      plannedAction: "pending actual review",
      status: "placeholder"
    },
    {
      id: "REV-PLACEHOLDER-002",
      reviewer: "Reviewer 2",
      commentType: "major",
      commentSummary: "Paste actual reviewer comment here.",
      manuscriptArea: "to be classified after reviews arrive",
      responseStrategy: "Separate empirical validity concerns from implementation concerns and address each with concrete text changes.",
      plannedAction: "pending actual review",
      status: "placeholder"
    },
    {
      id: "REV-PLACEHOLDER-003",
      reviewer: "Reviewer 3",
      commentType: "minor",
      commentSummary: "Paste actual reviewer comment here.",
      manuscriptArea: "to be classified after reviews arrive",
      responseStrategy: "Resolve wording, formatting, citation, and artifact-reference issues with direct change notes.",
      plannedAction: "pending actual review",
      status: "placeholder"
    }
  ];

  const responsePrinciples = [
    "Quote or paraphrase each reviewer concern before the response.",
    "State exactly what changed in the manuscript, table, figure, or supplementary artifact.",
    "Keep empirical claims aligned with the executed study data and the overclaim guard.",
    "Do not promise raw data release unless anonymization, consent, ethics, and data protection checks are complete.",
    "Mark unresolved issues explicitly and justify them professionally."
  ];

  const cameraReadyChecklist = [
    { id: "CR-001", item: "All reviewer comments are imported into the response matrix.", status: "needs-manual-work" },
    { id: "CR-002", item: "Each response maps to a concrete manuscript or supplement change.", status: "needs-manual-work" },
    { id: "CR-003", item: "Empirical claims are rechecked after revisions.", status: "needs-manual-work" },
    { id: "CR-004", item: "Data availability wording is updated with final DOI and repository URL if available.", status: "needs-manual-work" },
    { id: "CR-005", item: "Supplementary artifact filenames match the final submission archive.", status: archiveFiles > 0 ? "ready" : "blocked" },
    { id: "CR-006", item: "Checksum inventory from final submission archive is available.", status: filesWithChecksums === archiveFiles && archiveFiles > 0 ? "ready" : "blocked" },
    { id: "CR-007", item: "Venue-specific camera-ready formatting is checked.", status: "needs-manual-work" },
    { id: "CR-008", item: "Author metadata and acknowledgements are restored if the venue allows it after review.", status: "needs-manual-work" },
    { id: "CR-009", item: "Final PDF, source files, supplementary files, and response letter are prepared.", status: "needs-manual-work" },
    { id: "CR-010", item: "Upload checklist from final archive package is available.", status: uploadChecklist !== null && uploadChecks >= 10 ? "ready" : "blocked" }
  ];

  const revisionRiskRegister = [
    { id: "REV-RISK-001", risk: "Reviewer responses become generic and do not point to concrete changes.", mitigation: "require manuscript location and change summary for each response matrix row" },
    { id: "REV-RISK-002", risk: "Empirical claims are strengthened beyond the actual pilot evidence.", mitigation: "rerun claims guard and keep wording descriptive unless new evidence supports stronger claims" },
    { id: "REV-RISK-003", risk: "Repository DOI or URL remains a placeholder in camera-ready text.", mitigation: "camera-ready checklist blocks finalization until DOI status is checked" },
    { id: "REV-RISK-004", risk: "Blinding/anonymization state is inconsistent between review and camera-ready versions.", mitigation: "explicitly document whether metadata should remain anonymized or be restored" },
    { id: "REV-RISK-005", risk: "Supplementary artifacts drift from the manuscript text.", mitigation: "compare final supplement filenames against the final submission archive inventory" }
  ];

  const responseLetterDraft = [
    "# Response to Reviewers",
    "",
    `Manuscript: ${portalTitle}`,
    "",
    "Dear Program Chairs and Reviewers,",
    "",
    "We thank the reviewers for their careful and constructive feedback. We have revised the manuscript and supplementary materials accordingly. The response below is structured by reviewer and comment. For each point, we state the revision action and identify the affected manuscript or artifact location.",
    "",
    "## General revision summary",
    "",
    "- Reviewer comments have not yet been imported. Replace the placeholder matrix rows with the actual review text.",
    "- Empirical claims must remain bounded by the executed pilot data and the generated claims guard.",
    "- Data availability wording must be updated after final repository deposit and DOI assignment.",
    "",
    "## Reviewer comment matrix",
    "",
    ...reviewerCommentMatrix.map((comment) => `### ${comment.id}\n\nReviewer: ${comment.reviewer}\n\nType: ${comment.commentType}\n\nComment summary: ${comment.commentSummary}\n\nResponse strategy: ${comment.responseStrategy}\n\nPlanned action: ${comment.plannedAction}\n`),
    "",
    "Sincerely,",
    "The authors",
    ""
  ].join("\n");

  const reviewResponseChecklist = [
    { id: "RESP-001", item: "Final submission archive package is ready.", status: archiveReady ? "ready" : "blocked" },
    { id: "RESP-002", item: "Final submission archive README is available.", status: archiveReadme !== null ? "ready" : "blocked" },
    { id: "RESP-003", item: "Final submission portal metadata is available.", status: portalMetadata !== null ? "ready" : "blocked" },
    { id: "RESP-004", item: "Final submission file inventory is available.", status: fileInventory !== null ? "ready" : "blocked" },
    { id: "RESP-005", item: "Upload checklist is available.", status: uploadChecklist !== null ? "ready" : "blocked" },
    { id: "RESP-006", item: "Reviewer comment matrix template is generated.", status: reviewerCommentMatrix.length >= 3 ? "ready" : "blocked" },
    { id: "RESP-007", item: "Response letter draft is generated.", status: "ready" },
    { id: "RESP-008", item: "Actual reviewer comments must be inserted manually after review.", status: "needs-manual-work" },
    { id: "RESP-009", item: "Each actual comment must be linked to a concrete revision.", status: "needs-manual-work" },
    { id: "RESP-010", item: "Final camera-ready upload must be assembled manually.", status: "needs-manual-work" }
  ];

  const blockedItems = reviewResponseChecklist.filter((item) => item.status === "blocked");
  const readyForReviewResponsePreparation = archiveReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-review-response-package-1.124.0",
    generatedAt: new Date().toISOString(),
    readyForReviewResponsePreparation,
    sourceFinalSubmissionArchivePackage: archivePath,
    sourceFinalSubmissionArchiveDecision: archiveDecisionPath,
    portalTitle,
    archiveFiles,
    filesWithChecksums,
    reviewerCommentMatrix,
    responsePrinciples,
    cameraReadyChecklist,
    revisionRiskRegister,
    reviewResponseChecklist,
    recommendedNextStep: readyForReviewResponsePreparation
      ? "import actual reviewer comments after decision, fill the response matrix, and produce a camera-ready response letter"
      : "complete final submission archive package before preparing review response materials"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-review-response-package-decision-1.124.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForReviewResponsePreparation ? "pilot-empirical-review-response-package-ready" : "pilot-empirical-review-response-package-blocked",
    readyForReviewResponsePreparation,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: reviewResponseChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    reviewerCommentPlaceholders: reviewerCommentMatrix.length,
    cameraReadyChecks: cameraReadyChecklist.length,
    revisionRisks: revisionRiskRegister.length,
    responsePrinciples: responsePrinciples.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const matrixRows = [
    ["id", "reviewer", "commentType", "commentSummary", "manuscriptArea", "responseStrategy", "plannedAction", "status"],
    ...reviewerCommentMatrix.map((item) => [item.id, item.reviewer, item.commentType, item.commentSummary, item.manuscriptArea, item.responseStrategy, item.plannedAction, item.status])
  ];

  const cameraRows = [
    ["id", "item", "status"],
    ...cameraReadyChecklist.map((item) => [item.id, item.item, item.status])
  ];

  const riskRows = [
    ["id", "risk", "mitigation"],
    ...revisionRiskRegister.map((item) => [item.id, item.risk, item.mitigation])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-review-response-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-review-response-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-response-to-reviewers-draft.md"), responseLetterDraft, "utf-8");
  await writeFile(path.join(outputDir, "pilot-reviewer-comment-matrix.csv"), matrixRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-camera-ready-checklist.csv"), cameraRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-revision-risk-register.csv"), riskRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForReviewResponsePreparation) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
