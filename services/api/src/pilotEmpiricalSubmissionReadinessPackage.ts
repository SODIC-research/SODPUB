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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-submission-readiness-package"));

  const manuscriptPath = path.join(dataDir, "pilot-empirical-manuscript-integration-package", "pilot-empirical-manuscript-integration-package.json");
  const manuscriptDecisionPath = path.join(dataDir, "pilot-empirical-manuscript-integration-package", "pilot-empirical-manuscript-integration-package-decision.json");
  const overviewPath = path.join(dataDir, "pilot-empirical-manuscript-integration-package", "pilot-empirical-manuscript-integration-overview.md");
  const resultsInsertPath = path.join(dataDir, "pilot-empirical-manuscript-integration-package", "pilot-empirical-manuscript-results-section.md");
  const methodsInsertPath = path.join(dataDir, "pilot-empirical-manuscript-integration-package", "pilot-empirical-methods-data-availability-insert.md");
  const tableMapPath = path.join(dataDir, "pilot-empirical-manuscript-integration-package", "pilot-empirical-tables-and-supplements-map.csv");
  const integrationChecklistPath = path.join(dataDir, "pilot-empirical-manuscript-integration-package", "pilot-empirical-manuscript-integration-checklist.csv");

  const manuscriptPackage = await readJson<GenericObject>(manuscriptPath);
  const manuscriptDecision = await readJson<GenericObject>(manuscriptDecisionPath);
  const overviewText = await readText(overviewPath);
  const resultsText = await readText(resultsInsertPath);
  const methodsText = await readText(methodsInsertPath);
  const tableMapText = await readText(tableMapPath);
  const integrationChecklistText = await readText(integrationChecklistPath);

  const manuscriptReady = textAt(manuscriptDecision, "decision") === "pilot-empirical-manuscript-integration-package-ready" && boolAt(manuscriptDecision, "readyForManuscriptIntegration");
  const manuscriptSections = numberAt(manuscriptDecision, "manuscriptSections") ?? 0;
  const mappedArtifacts = numberAt(manuscriptDecision, "mappedArtifacts") ?? 0;
  const publicFiles = numberAt(manuscriptDecision, "publicFiles") ?? 0;
  const restrictedFiles = numberAt(manuscriptDecision, "restrictedFiles") ?? 0;

  const submissionMetadata = {
    schemaVersion: "sodpub-pilot-empirical-submission-metadata-1.122.0",
    title: "SODPUB: Workflow-Driven Evidence Generation for Auditable Open Data Publishing",
    shortTitle: "SODPUB Workflow Evidence",
    abstractDraft: "This manuscript presents SODPUB, a workflow-driven evidence infrastructure for auditable open data publishing. The system separates the research-core workflow evidence pipeline from operational support layers and prepares empirical pilot evaluation artifacts, result reporting, data availability, and reproducibility materials. The empirical components should be interpreted as pilot observations unless strengthened by real executed study data and venue-specific review.",
    keywords: [
      "open data",
      "open government data",
      "workflow evidence",
      "metadata quality",
      "reproducibility",
      "data publishing",
      "auditability"
    ],
    contributionBullets: [
      "workflow-based evidence generation for open data publishing",
      "separation of research-core and operational support layers",
      "empirical pilot planning, analysis, reporting, and data availability pipeline",
      "overclaim controls for descriptive pilot observations"
    ]
  };

  const artifactManifest = [
    { id: "SUBART-001", artifact: path.relative(dataDir, overviewPath), purpose: "manuscript integration overview", exists: overviewText !== null },
    { id: "SUBART-002", artifact: path.relative(dataDir, resultsInsertPath), purpose: "results manuscript insert", exists: resultsText !== null },
    { id: "SUBART-003", artifact: path.relative(dataDir, methodsInsertPath), purpose: "methods and data availability insert", exists: methodsText !== null },
    { id: "SUBART-004", artifact: path.relative(dataDir, tableMapPath), purpose: "tables and supplementary materials mapping", exists: tableMapText !== null },
    { id: "SUBART-005", artifact: path.relative(dataDir, integrationChecklistPath), purpose: "manuscript integration checklist", exists: integrationChecklistText !== null }
  ];

  const submissionChecklist = [
    { id: "SUBMIT-001", item: "Manuscript integration package is ready.", status: manuscriptReady ? "ready" : "blocked" },
    { id: "SUBMIT-002", item: "Manuscript overview is available.", status: overviewText !== null ? "ready" : "blocked" },
    { id: "SUBMIT-003", item: "Results insert is available.", status: resultsText !== null ? "ready" : "blocked" },
    { id: "SUBMIT-004", item: "Methods and data availability insert is available.", status: methodsText !== null ? "ready" : "blocked" },
    { id: "SUBMIT-005", item: "Tables and supplements map is available.", status: tableMapText !== null ? "ready" : "blocked" },
    { id: "SUBMIT-006", item: "At least five manuscript sections are mapped.", status: manuscriptSections >= 5 ? "ready" : "blocked" },
    { id: "SUBMIT-007", item: "At least five artifacts are mapped.", status: mappedArtifacts >= 5 ? "ready" : "blocked" },
    { id: "SUBMIT-008", item: "Title, abstract, keywords, and contribution bullets are drafted.", status: "ready" },
    { id: "SUBMIT-009", item: "Venue-specific word/page limits must be checked manually.", status: "needs-manual-work" },
    { id: "SUBMIT-010", item: "Final anonymization or double-blind requirements must be checked manually.", status: "needs-manual-work" },
    { id: "SUBMIT-011", item: "Final DOI and repository URL placeholders must be replaced after deposit.", status: "needs-manual-work" },
    { id: "SUBMIT-012", item: "Final empirical claims must be checked against actual executed study data.", status: "needs-manual-work" }
  ];

  const blindingChecklist = [
    { id: "BLIND-001", check: "Author names removed from manuscript for double-blind review.", appliesTo: "double-blind venues", status: "needs-manual-verification" },
    { id: "BLIND-002", check: "Repository links replaced by anonymized review links where required.", appliesTo: "double-blind venues", status: "needs-manual-verification" },
    { id: "BLIND-003", check: "Acknowledgements and funding statements anonymized where required.", appliesTo: "double-blind venues", status: "needs-manual-verification" },
    { id: "BLIND-004", check: "Self-citations phrased neutrally where required.", appliesTo: "double-blind venues", status: "needs-manual-verification" },
    { id: "BLIND-005", check: "Supplementary materials checked for author metadata.", appliesTo: "all venues", status: "needs-manual-verification" }
  ];

  const coverLetterDraft = [
    "Dear Program Chairs,",
    "",
    "We are pleased to submit the manuscript \"SODPUB: Workflow-Driven Evidence Generation for Auditable Open Data Publishing\" for consideration.",
    "",
    "The submission presents a workflow-driven evidence infrastructure that formalizes open data publishing as an auditable process. The contribution focuses on structured evidence generation, explicit separation of research-core and operational support layers, empirical pilot-readiness artifacts, and overclaim-aware result reporting.",
    "",
    "The manuscript is accompanied by prepared supplementary materials, including result-reporting inserts, data availability text, supplementary material mapping, and repository-deposit preparation artifacts. Raw run-level empirical data remain subject to anonymization, consent, ethics, and data protection checks.",
    "",
    "Sincerely,",
    "The authors"
  ].join("\n");

  const submissionRiskRegister = [
    { id: "RISK-SUB-001", risk: "empirical wording overstates pilot observations", mitigation: "use overclaim contract and claims guard before submission" },
    { id: "RISK-SUB-002", risk: "data availability wording promises raw data before approval", mitigation: "use restricted-data wording until anonymization and data protection are confirmed" },
    { id: "RISK-SUB-003", risk: "double-blind requirements are violated by repository metadata", mitigation: "use anonymized links and remove author traces when venue requires double blind" },
    { id: "RISK-SUB-004", risk: "venue page or word limit is exceeded", mitigation: "check target template before final submission" },
    { id: "RISK-SUB-005", risk: "DOI placeholders remain in final version", mitigation: "replace placeholders after deposit or explicitly mark as pending before review" }
  ];

  const blockedItems = submissionChecklist.filter((item) => item.status === "blocked");
  const readyForSubmissionPreparation = manuscriptReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-1.122.0",
    generatedAt: new Date().toISOString(),
    readyForSubmissionPreparation,
    sourceManuscriptIntegrationPackage: manuscriptPath,
    sourceManuscriptIntegrationDecision: manuscriptDecisionPath,
    manuscriptSections,
    mappedArtifacts,
    publicFiles,
    restrictedFiles,
    submissionMetadata,
    artifactManifest,
    submissionChecklist,
    blindingChecklist,
    coverLetterDraft,
    submissionRiskRegister,
    sourceManuscriptIntegrationSummary: {
      supplementaryMaterialSummary: Array.isArray(manuscriptPackage?.supplementaryMaterialSummary) ? manuscriptPackage.supplementaryMaterialSummary.length : 0,
      recommendedNextStep: textAt(manuscriptPackage, "recommendedNextStep")
    },
    recommendedNextStep: readyForSubmissionPreparation
      ? "select the target venue, apply venue formatting, verify blinding/data availability wording, and assemble the final submission archive"
      : "complete manuscript integration artifacts before preparing submission"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-submission-readiness-package-decision-1.122.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForSubmissionPreparation ? "pilot-empirical-submission-readiness-package-ready" : "pilot-empirical-submission-readiness-package-blocked",
    readyForSubmissionPreparation,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: submissionChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    manuscriptSections,
    mappedArtifacts,
    artifactManifestItems: artifactManifest.length,
    blindingChecks: blindingChecklist.length,
    submissionRisks: submissionRiskRegister.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const titleAbstractKeywordsMd = [
    "# SODPUB Submission Title, Abstract, and Keywords",
    "",
    `Title: ${submissionMetadata.title}`,
    "",
    `Short title: ${submissionMetadata.shortTitle}`,
    "",
    "## Abstract draft",
    "",
    submissionMetadata.abstractDraft,
    "",
    "## Keywords",
    "",
    ...submissionMetadata.keywords.map((keyword) => `- ${keyword}`),
    "",
    "## Contribution bullets",
    "",
    ...submissionMetadata.contributionBullets.map((bullet) => `- ${bullet}`),
    ""
  ].join("\n");

  const readinessMd = [
    "# SODPUB Empirical Submission Readiness Report",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    `Ready for submission preparation: ${readyForSubmissionPreparation}`,
    "",
    "## Artifact manifest",
    "",
    ...artifactManifest.map((item) => `- ${item.id}: ${item.artifact}; ${item.purpose}; exists=${item.exists}`),
    "",
    "## Submission risks",
    "",
    ...submissionRiskRegister.map((item) => `- ${item.id}: ${item.risk}; mitigation=${item.mitigation}`),
    ""
  ].join("\n");

  const manifestRows = [
    ["id", "artifact", "purpose", "exists"],
    ...artifactManifest.map((item) => [item.id, item.artifact, item.purpose, String(item.exists)])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...submissionChecklist.map((item) => [item.id, item.item, item.status])
  ];

  const blindingRows = [
    ["id", "check", "appliesTo", "status"],
    ...blindingChecklist.map((item) => [item.id, item.check, item.appliesTo, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-submission-readiness-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-submission-readiness-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-submission-title-abstract-keywords.md"), titleAbstractKeywordsMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-submission-cover-letter-draft.md"), coverLetterDraft, "utf-8");
  await writeFile(path.join(outputDir, "pilot-submission-readiness-report.md"), readinessMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-submission-artifact-manifest.csv"), manifestRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-submission-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-submission-blinding-checklist.csv"), blindingRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForSubmissionPreparation) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
