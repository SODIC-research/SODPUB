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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-camera-ready-package"));

  const reviewPath = path.join(dataDir, "pilot-empirical-review-response-package", "pilot-empirical-review-response-package.json");
  const reviewDecisionPath = path.join(dataDir, "pilot-empirical-review-response-package", "pilot-empirical-review-response-package-decision.json");
  const responseDraftPath = path.join(dataDir, "pilot-empirical-review-response-package", "pilot-response-to-reviewers-draft.md");
  const reviewerMatrixPath = path.join(dataDir, "pilot-empirical-review-response-package", "pilot-reviewer-comment-matrix.csv");
  const cameraChecklistPath = path.join(dataDir, "pilot-empirical-review-response-package", "pilot-camera-ready-checklist.csv");
  const revisionRiskPath = path.join(dataDir, "pilot-empirical-review-response-package", "pilot-revision-risk-register.csv");

  const reviewPackage = await readJson<GenericObject>(reviewPath);
  const reviewDecision = await readJson<GenericObject>(reviewDecisionPath);
  const responseDraft = await readText(responseDraftPath);
  const reviewerMatrix = await readText(reviewerMatrixPath);
  const cameraChecklist = await readText(cameraChecklistPath);
  const revisionRisk = await readText(revisionRiskPath);

  const reviewReady = textAt(reviewDecision, "decision") === "pilot-empirical-review-response-package-ready" && boolAt(reviewDecision, "readyForReviewResponsePreparation");
  const reviewerCommentPlaceholders = numberAt(reviewDecision, "reviewerCommentPlaceholders") ?? 0;
  const cameraReadyChecks = numberAt(reviewDecision, "cameraReadyChecks") ?? 0;
  const revisionRisks = numberAt(reviewDecision, "revisionRisks") ?? 0;
  const responsePrinciples = numberAt(reviewDecision, "responsePrinciples") ?? 0;
  const portalTitle = textAt(reviewPackage, "portalTitle") || "SODPUB: Workflow-Driven Evidence Generation for Auditable Open Data Publishing";

  const cameraReadyChangeLog = [
    { id: "CR-CHANGE-001", area: "Reviewer responses", requiredChange: "Replace placeholder reviewer rows with actual review comments and responses.", evidenceSource: "pilot-reviewer-comment-matrix.csv", status: "needs-manual-work" },
    { id: "CR-CHANGE-002", area: "Manuscript", requiredChange: "Apply concrete text changes linked to each reviewer response.", evidenceSource: "response-to-reviewers draft and final manuscript", status: "needs-manual-work" },
    { id: "CR-CHANGE-003", area: "Empirical claims", requiredChange: "Recheck every empirical claim against executed pilot data and overclaim guard.", evidenceSource: "claims guard and empirical result package", status: "needs-manual-work" },
    { id: "CR-CHANGE-004", area: "Data availability", requiredChange: "Replace DOI and repository placeholders when final deposit metadata are available.", evidenceSource: "repository deposit and data availability packages", status: "needs-manual-work" },
    { id: "CR-CHANGE-005", area: "Supplementary materials", requiredChange: "Synchronize final supplement filenames, checksums, and manuscript references.", evidenceSource: "final submission archive inventory", status: "needs-manual-work" }
  ];

  const responseIntegrationPlan = [
    { id: "RESPINT-001", step: "Import actual reviewer comments into the matrix.", output: "filled reviewer-comment-matrix" },
    { id: "RESPINT-002", step: "Write one response per reviewer concern.", output: "response-to-reviewers final draft" },
    { id: "RESPINT-003", step: "Map each response to manuscript or supplement locations.", output: "revision trace" },
    { id: "RESPINT-004", step: "Confirm whether the response requires new analysis or only wording changes.", output: "analysis impact note" },
    { id: "RESPINT-005", step: "Check response tone for precision and non-defensiveness.", output: "response quality gate" }
  ];

  const doiRepositoryChecklist = [
    { id: "DOI-001", item: "Repository DOI assigned or explicitly marked pending.", status: "needs-manual-work" },
    { id: "DOI-002", item: "Repository URL inserted in data availability statement.", status: "needs-manual-work" },
    { id: "DOI-003", item: "Dataset citation synchronized with final DOI.", status: "needs-manual-work" },
    { id: "DOI-004", item: "Supplementary materials reference the same repository version.", status: "needs-manual-work" },
    { id: "DOI-005", item: "Camera-ready manuscript and response letter use consistent DOI wording.", status: "needs-manual-work" }
  ];

  const supplementSyncChecklist = [
    { id: "SUPSYNC-001", item: "Final supplementary filenames match manuscript references.", status: "needs-manual-work" },
    { id: "SUPSYNC-002", item: "Public and restricted artifacts are clearly separated.", status: "needs-manual-work" },
    { id: "SUPSYNC-003", item: "Checksum inventory is regenerated after final supplement edits.", status: "needs-manual-work" },
    { id: "SUPSYNC-004", item: "Anonymized review-only files are replaced or de-anonymized according to venue rules.", status: "needs-manual-work" },
    { id: "SUPSYNC-005", item: "Raw data access wording matches consent and data protection status.", status: "needs-manual-work" }
  ];

  const readinessChecklist = [
    { id: "CAM-001", item: "Review response package is ready.", status: reviewReady ? "ready" : "blocked" },
    { id: "CAM-002", item: "Response-to-reviewers draft is available.", status: responseDraft !== null ? "ready" : "blocked" },
    { id: "CAM-003", item: "Reviewer comment matrix is available.", status: reviewerMatrix !== null && reviewerCommentPlaceholders >= 3 ? "ready" : "blocked" },
    { id: "CAM-004", item: "Camera-ready checklist is available.", status: cameraChecklist !== null && cameraReadyChecks >= 10 ? "ready" : "blocked" },
    { id: "CAM-005", item: "Revision risk register is available.", status: revisionRisk !== null && revisionRisks >= 5 ? "ready" : "blocked" },
    { id: "CAM-006", item: "Response principles are available.", status: responsePrinciples >= 5 ? "ready" : "blocked" },
    { id: "CAM-007", item: "Camera-ready changelog is generated.", status: cameraReadyChangeLog.length >= 5 ? "ready" : "blocked" },
    { id: "CAM-008", item: "Actual reviewer comments must be imported manually.", status: "needs-manual-work" },
    { id: "CAM-009", item: "Final manuscript PDF/source must be produced manually.", status: "needs-manual-work" },
    { id: "CAM-010", item: "Final DOI/repository details must be checked manually.", status: "needs-manual-work" },
    { id: "CAM-011", item: "Final venue upload package must be assembled manually.", status: "needs-manual-work" }
  ];

  const blockedItems = readinessChecklist.filter((item) => item.status === "blocked");
  const readyForCameraReadyPreparation = reviewReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-camera-ready-package-1.125.0",
    generatedAt: new Date().toISOString(),
    readyForCameraReadyPreparation,
    sourceReviewResponsePackage: reviewPath,
    sourceReviewResponseDecision: reviewDecisionPath,
    portalTitle,
    reviewerCommentPlaceholders,
    cameraReadyChecks,
    revisionRisks,
    responsePrinciples,
    responseIntegrationPlan,
    cameraReadyChangeLog,
    doiRepositoryChecklist,
    supplementSyncChecklist,
    readinessChecklist,
    recommendedNextStep: readyForCameraReadyPreparation
      ? "import actual reviewer comments, complete the response matrix, update manuscript and supplements, and assemble the camera-ready upload"
      : "complete review response package artifacts before camera-ready preparation"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-camera-ready-package-decision-1.125.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForCameraReadyPreparation ? "pilot-empirical-camera-ready-package-ready" : "pilot-empirical-camera-ready-package-blocked",
    readyForCameraReadyPreparation,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: readinessChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    responseIntegrationSteps: responseIntegrationPlan.length,
    cameraReadyChanges: cameraReadyChangeLog.length,
    doiChecks: doiRepositoryChecklist.length,
    supplementSyncChecks: supplementSyncChecklist.length,
    readinessChecks: readinessChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const overviewMd = [
    "# SODPUB Pilot Empirical Camera-Ready Preparation",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    `Manuscript: ${portalTitle}`,
    "",
    "## Response integration plan",
    "",
    ...responseIntegrationPlan.map((item) => `- ${item.id}: ${item.step} Output: ${item.output}`),
    "",
    "## Camera-ready changelog template",
    "",
    ...cameraReadyChangeLog.map((item) => `- ${item.id}: ${item.area}. ${item.requiredChange} Source: ${item.evidenceSource}`),
    "",
    "## Manual warning",
    "",
    "This package does not contain actual reviewer comments. Reviewer text, concrete manuscript changes, DOI values, and final venue files must be inserted manually.",
    ""
  ].join("\n");

  const changelogRows = [
    ["id", "area", "requiredChange", "evidenceSource", "status"],
    ...cameraReadyChangeLog.map((item) => [item.id, item.area, item.requiredChange, item.evidenceSource, item.status])
  ];

  const doiRows = [
    ["id", "item", "status"],
    ...doiRepositoryChecklist.map((item) => [item.id, item.item, item.status])
  ];

  const syncRows = [
    ["id", "item", "status"],
    ...supplementSyncChecklist.map((item) => [item.id, item.item, item.status])
  ];

  const readinessRows = [
    ["id", "item", "status"],
    ...readinessChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-camera-ready-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-camera-ready-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-camera-ready-overview.md"), overviewMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-camera-ready-change-log.csv"), changelogRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-camera-ready-doi-repository-checklist.csv"), doiRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-camera-ready-supplement-sync-checklist.csv"), syncRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-camera-ready-readiness-checklist.csv"), readinessRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForCameraReadyPreparation) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
