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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-publication-release-package"));

  const cameraReadyPath = path.join(dataDir, "pilot-empirical-camera-ready-package", "pilot-empirical-camera-ready-package.json");
  const cameraReadyDecisionPath = path.join(dataDir, "pilot-empirical-camera-ready-package", "pilot-empirical-camera-ready-package-decision.json");
  const overviewPath = path.join(dataDir, "pilot-empirical-camera-ready-package", "pilot-camera-ready-overview.md");
  const changeLogPath = path.join(dataDir, "pilot-empirical-camera-ready-package", "pilot-camera-ready-change-log.csv");
  const doiChecklistPath = path.join(dataDir, "pilot-empirical-camera-ready-package", "pilot-camera-ready-doi-repository-checklist.csv");
  const supplementSyncPath = path.join(dataDir, "pilot-empirical-camera-ready-package", "pilot-camera-ready-supplement-sync-checklist.csv");
  const readinessChecklistPath = path.join(dataDir, "pilot-empirical-camera-ready-package", "pilot-camera-ready-readiness-checklist.csv");

  const cameraReadyPackage = await readJson<GenericObject>(cameraReadyPath);
  const cameraReadyDecision = await readJson<GenericObject>(cameraReadyDecisionPath);
  const overviewText = await readText(overviewPath);
  const changeLogText = await readText(changeLogPath);
  const doiChecklistText = await readText(doiChecklistPath);
  const supplementSyncText = await readText(supplementSyncPath);
  const readinessChecklistText = await readText(readinessChecklistPath);

  const cameraReadyReady = textAt(cameraReadyDecision, "decision") === "pilot-empirical-camera-ready-package-ready" && boolAt(cameraReadyDecision, "readyForCameraReadyPreparation");
  const responseIntegrationSteps = numberAt(cameraReadyDecision, "responseIntegrationSteps") ?? 0;
  const cameraReadyChanges = numberAt(cameraReadyDecision, "cameraReadyChanges") ?? 0;
  const doiChecks = numberAt(cameraReadyDecision, "doiChecks") ?? 0;
  const supplementSyncChecks = numberAt(cameraReadyDecision, "supplementSyncChecks") ?? 0;
  const readinessChecks = numberAt(cameraReadyDecision, "readinessChecks") ?? 0;
  const portalTitle = textAt(cameraReadyPackage, "portalTitle") || "SODPUB: Workflow-Driven Evidence Generation for Auditable Open Data Publishing";

  const publicationReleasePlan = [
    { id: "PUBREL-001", step: "Confirm final camera-ready manuscript was accepted or published by the venue.", output: "publication status confirmation", status: "needs-manual-work" },
    { id: "PUBREL-002", step: "Finalize repository DOI, software release DOI, dataset DOI, and public landing page URLs.", output: "final DOI/URL register", status: "needs-manual-work" },
    { id: "PUBREL-003", step: "Synchronize final manuscript citation, dataset citation, software citation, and repository metadata.", output: "citation synchronization report", status: "needs-manual-work" },
    { id: "PUBREL-004", step: "Publish or unlock public supplementary materials while preserving restricted raw-data controls.", output: "public artifact release state", status: "needs-manual-work" },
    { id: "PUBREL-005", step: "Create post-publication release notes and reproducibility landing text.", output: "publication release notes", status: "ready" }
  ];

  const finalIdentifierRegister = [
    { id: "ID-001", kind: "paper DOI", value: "to-be-inserted-after-publication", status: "needs-manual-work" },
    { id: "ID-002", kind: "dataset DOI", value: "to-be-inserted-after-repository-release", status: "needs-manual-work" },
    { id: "ID-003", kind: "software release DOI", value: "to-be-inserted-after-software-archive", status: "needs-manual-work" },
    { id: "ID-004", kind: "repository URL", value: "to-be-inserted-after-public-release", status: "needs-manual-work" },
    { id: "ID-005", kind: "project landing page", value: "optional-public-page-to-be-added", status: "needs-manual-work" }
  ];

  const citationUpdatePlan = [
    { id: "CITUP-001", citationTarget: "paper", action: "Insert final paper DOI, proceedings URL, and publication venue metadata.", status: "needs-manual-work" },
    { id: "CITUP-002", citationTarget: "dataset", action: "Insert dataset DOI and final repository landing page.", status: "needs-manual-work" },
    { id: "CITUP-003", citationTarget: "software", action: "Insert tagged software release and archive DOI if available.", status: "needs-manual-work" },
    { id: "CITUP-004", citationTarget: "README", action: "Update reproduction instructions with final artifact locations.", status: "needs-manual-work" },
    { id: "CITUP-005", citationTarget: "data availability statement", action: "Replace pending wording with final DOI and access-status wording.", status: "needs-manual-work" }
  ];

  const publicArtifactSync = [
    { id: "ARTSYNC-001", artifactClass: "aggregated KPI summaries", publicState: "publishable after final verification", requiredAction: "confirm filenames and checksums" },
    { id: "ARTSYNC-002", artifactClass: "codebook and replication README", publicState: "publishable after final verification", requiredAction: "confirm DOI and repository links" },
    { id: "ARTSYNC-003", artifactClass: "claims guard and reporting checklist", publicState: "publishable after final verification", requiredAction: "confirm no review-only metadata remains" },
    { id: "ARTSYNC-004", artifactClass: "raw run-level data", publicState: "restricted unless release approval is complete", requiredAction: "confirm consent, anonymization, ethics, and data protection state" },
    { id: "ARTSYNC-005", artifactClass: "review-response materials", publicState: "optional and venue-dependent", requiredAction: "confirm whether response letters may be shared" }
  ];

  const releaseNotesDraft = [
    "# SODPUB Pilot Empirical Publication Release Notes",
    "",
    `Manuscript: ${portalTitle}`,
    "",
    "## Release status",
    "",
    "This release package is prepared for the post-acceptance/publication stage. It does not assert that the manuscript has already been published.",
    "",
    "## Public artifacts",
    "",
    "- Aggregated empirical KPI summaries can be released after final verification.",
    "- Codebook, replication README, claims guard, and reporting checklist can be released after final verification.",
    "- Raw run-level data remain restricted unless anonymization, consent, ethics, and data protection approval are complete.",
    "",
    "## Identifier placeholders",
    "",
    "- Paper DOI: to be inserted after publication.",
    "- Dataset DOI: to be inserted after repository release.",
    "- Software release DOI: to be inserted after software archive release.",
    ""
  ].join("\n");

  const publicationChecklist = [
    { id: "PUB-001", item: "Camera-ready package is ready.", status: cameraReadyReady ? "ready" : "blocked" },
    { id: "PUB-002", item: "Camera-ready overview is available.", status: overviewText !== null ? "ready" : "blocked" },
    { id: "PUB-003", item: "Camera-ready change log is available.", status: changeLogText !== null && cameraReadyChanges >= 5 ? "ready" : "blocked" },
    { id: "PUB-004", item: "DOI/repository checklist is available.", status: doiChecklistText !== null && doiChecks >= 5 ? "ready" : "blocked" },
    { id: "PUB-005", item: "Supplement synchronization checklist is available.", status: supplementSyncText !== null && supplementSyncChecks >= 5 ? "ready" : "blocked" },
    { id: "PUB-006", item: "Camera-ready readiness checklist is available.", status: readinessChecklistText !== null && readinessChecks >= 10 ? "ready" : "blocked" },
    { id: "PUB-007", item: "Response integration steps are available.", status: responseIntegrationSteps >= 5 ? "ready" : "blocked" },
    { id: "PUB-008", item: "Release notes draft is generated.", status: "ready" },
    { id: "PUB-009", item: "Final paper DOI must be inserted manually.", status: "needs-manual-work" },
    { id: "PUB-010", item: "Final dataset/software DOI and repository URLs must be inserted manually.", status: "needs-manual-work" },
    { id: "PUB-011", item: "Public/restricted artifact visibility must be checked manually.", status: "needs-manual-work" },
    { id: "PUB-012", item: "Post-publication dissemination text must be approved manually.", status: "needs-manual-work" }
  ];

  const blockedItems = publicationChecklist.filter((item) => item.status === "blocked");
  const readyForPublicationReleasePreparation = cameraReadyReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-publication-release-package-1.126.0",
    generatedAt: new Date().toISOString(),
    readyForPublicationReleasePreparation,
    sourceCameraReadyPackage: cameraReadyPath,
    sourceCameraReadyDecision: cameraReadyDecisionPath,
    portalTitle,
    publicationReleasePlan,
    finalIdentifierRegister,
    citationUpdatePlan,
    publicArtifactSync,
    publicationChecklist,
    recommendedNextStep: readyForPublicationReleasePreparation
      ? "after acceptance/publication, insert final DOI and repository identifiers, synchronize citations, and release public artifacts"
      : "complete camera-ready artifacts before publication-release preparation"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-publication-release-package-decision-1.126.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForPublicationReleasePreparation ? "pilot-empirical-publication-release-package-ready" : "pilot-empirical-publication-release-package-blocked",
    readyForPublicationReleasePreparation,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: publicationChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    releasePlanSteps: publicationReleasePlan.length,
    identifierSlots: finalIdentifierRegister.length,
    citationUpdates: citationUpdatePlan.length,
    publicArtifactSyncItems: publicArtifactSync.length,
    publicationChecks: publicationChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const overviewMd = [
    "# SODPUB Pilot Empirical Publication Release Package",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    `Manuscript: ${portalTitle}`,
    "",
    "## Release plan",
    "",
    ...publicationReleasePlan.map((item) => `- ${item.id}: ${item.step} Output: ${item.output}`),
    "",
    "## Identifier register",
    "",
    ...finalIdentifierRegister.map((item) => `- ${item.id}: ${item.kind}; value=${item.value}; status=${item.status}`),
    "",
    "## Public artifact synchronization",
    "",
    ...publicArtifactSync.map((item) => `- ${item.id}: ${item.artifactClass}; publicState=${item.publicState}; requiredAction=${item.requiredAction}`),
    ""
  ].join("\n");

  const releaseRows = [
    ["id", "step", "output", "status"],
    ...publicationReleasePlan.map((item) => [item.id, item.step, item.output, item.status])
  ];

  const identifierRows = [
    ["id", "kind", "value", "status"],
    ...finalIdentifierRegister.map((item) => [item.id, item.kind, item.value, item.status])
  ];

  const artifactRows = [
    ["id", "artifactClass", "publicState", "requiredAction"],
    ...publicArtifactSync.map((item) => [item.id, item.artifactClass, item.publicState, item.requiredAction])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...publicationChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-publication-release-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-publication-release-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-publication-release-overview.md"), overviewMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-publication-release-notes-draft.md"), releaseNotesDraft, "utf-8");
  await writeFile(path.join(outputDir, "pilot-publication-release-plan.csv"), releaseRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-publication-identifier-register.csv"), identifierRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-public-artifact-sync.csv"), artifactRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-publication-release-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForPublicationReleasePreparation) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
