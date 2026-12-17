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

const arrayAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return [];
  const value = (obj as Record<string, unknown>)[key];
  return Array.isArray(value) ? value : [];
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const splitAccess = (artifact: string) => {
  if (artifact.includes("pilot-measurement-data.csv")) return "restricted-until-anonymization-approved";
  if (artifact.includes("anonymization")) return "internal-review";
  return "public";
};

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-repository-deposit-package"));

  const dataPublicationPath = path.join(dataDir, "pilot-empirical-data-publication-package", "pilot-empirical-data-publication-package.json");
  const dataPublicationDecisionPath = path.join(dataDir, "pilot-empirical-data-publication-package", "pilot-empirical-data-publication-package-decision.json");
  const codebookPath = path.join(dataDir, "pilot-empirical-data-publication-package", "pilot-empirical-data-codebook.md");
  const replicationReadmePath = path.join(dataDir, "pilot-empirical-data-publication-package", "pilot-empirical-replication-readme.md");
  const publicationManifestPath = path.join(dataDir, "pilot-empirical-data-publication-package", "pilot-empirical-publication-manifest.csv");
  const anonymizationChecklistPath = path.join(dataDir, "pilot-empirical-data-publication-package", "pilot-empirical-anonymization-checklist.csv");

  const dataPublicationPackage = await readJson<GenericObject>(dataPublicationPath);
  const dataPublicationDecision = await readJson<GenericObject>(dataPublicationDecisionPath);
  const codebook = await readText(codebookPath);
  const replicationReadme = await readText(replicationReadmePath);
  const publicationManifest = await readText(publicationManifestPath);
  const anonymizationChecklist = await readText(anonymizationChecklistPath);

  const dataPublicationReady = textAt(dataPublicationDecision, "decision") === "pilot-empirical-data-publication-package-ready" && boolAt(dataPublicationDecision, "readyForDataPublicationPreparation");
  const manifestItems = numberAt(dataPublicationDecision, "manifestItems") ?? 0;
  const codebookFields = numberAt(dataPublicationDecision, "codebookFields") ?? 0;
  const observedRows = numberAt(dataPublicationDecision, "observedRows") ?? 0;
  const conditionsObserved = numberAt(dataPublicationDecision, "conditionsObserved") ?? 0;
  const manualWork = Array.isArray(dataPublicationDecision?.manualWorkRemaining) ? dataPublicationDecision.manualWorkRemaining.map(String) : [];

  const sourceManifest = arrayAt(dataPublicationPackage, "publicationManifest") as Array<GenericObject>;
  const depositFiles = sourceManifest.map((item, index) => {
    const artifact = textAt(item, "artifact");
    return {
      id: `DEPOSIT-FILE-${String(index + 1).padStart(3, "0")}`,
      artifact,
      exists: boolAt(item, "exists"),
      category: textAt(item, "category") || "documentation",
      access: splitAccess(artifact),
      publishRecommendation: textAt(item, "publishRecommendation"),
      sizeBytes: numberAt(item, "sizeBytes") ?? 0
    };
  });

  const repositoryMetadata = {
    schemaVersion: "sodpub-pilot-empirical-repository-metadata-1.119.0",
    title: "SODPUB Pilot Empirical Study Data and Reproducibility Package",
    creators: [
      { name: "Florian Hahn", affiliation: "Chemnitz University of Technology", role: "researcher" }
    ],
    description: "Empirical pilot data, KPI summaries, result-reporting artifacts, codebook, and replication instructions for evaluating workflow-driven evidence generation in open data publishing.",
    keywords: [
      "open data",
      "open government data",
      "workflow evidence",
      "reproducibility",
      "metadata quality",
      "DCAT",
      "pilot study"
    ],
    resourceType: "dataset",
    language: "eng",
    license: "CC-BY-4.0 for documentation and aggregated outputs when permitted; raw measurement data subject to anonymization, consent, and data protection review",
    relatedIdentifiers: [
      { relation: "isSupplementTo", identifier: "associated paper or dissertation chapter DOI to be added" },
      { relation: "isDerivedFrom", identifier: "SODPUB software release DOI to be added" }
    ],
    accessRights: "mixed public and restricted access until anonymization and consent checks are completed"
  };

  const repositoryTargets = [
    { id: "REPO-001", name: "Zenodo", fit: "software and dataset DOI deposit", status: "metadata-ready" },
    { id: "REPO-002", name: "Dataverse", fit: "structured empirical data deposit with restricted files", status: "metadata-ready" },
    { id: "REPO-003", name: "OSF", fit: "project-level reproducibility bundle", status: "metadata-ready" },
    { id: "REPO-004", name: "institutional repository", fit: "university-controlled long-term record", status: "metadata-ready" }
  ];

  const accessPlan = [
    { id: "ACCESS-001", class: "public", files: depositFiles.filter((file) => file.access === "public").length, rule: "Documentation, aggregated KPI summaries, codebooks, and replication instructions can be public when no identifiers are included." },
    { id: "ACCESS-002", class: "restricted-until-anonymization-approved", files: depositFiles.filter((file) => file.access === "restricted-until-anonymization-approved").length, rule: "Run-level measurement data require anonymization, consent, and data protection review before public release." },
    { id: "ACCESS-003", class: "internal-review", files: depositFiles.filter((file) => file.access === "internal-review").length, rule: "Review checklists document governance decisions and should be retained internally when they contain reviewer traces." }
  ];

  const citationText = [
    "Hahn, F. (2026). SODPUB Pilot Empirical Study Data and Reproducibility Package.",
    "Dataset and reproducibility package. DOI to be assigned after repository deposit.",
    "Use together with the corresponding SODPUB software release and paper/dissertation chapter."
  ].join(" ");

  const depositChecklist = [
    { id: "DEP-001", item: "Empirical data publication package is ready.", status: dataPublicationReady ? "ready" : "blocked" },
    { id: "DEP-002", item: "Publication manifest is available.", status: publicationManifest !== null && manifestItems > 0 ? "ready" : "blocked" },
    { id: "DEP-003", item: "Codebook is available.", status: codebook !== null && codebookFields > 0 ? "ready" : "blocked" },
    { id: "DEP-004", item: "Replication README is available.", status: replicationReadme !== null ? "ready" : "blocked" },
    { id: "DEP-005", item: "Anonymization checklist is available.", status: anonymizationChecklist !== null ? "ready" : "blocked" },
    { id: "DEP-006", item: "Repository metadata is generated.", status: "ready" },
    { id: "DEP-007", item: "DOI and final repository URL must be added after deposit.", status: "needs-manual-work" },
    { id: "DEP-008", item: "Raw measurement data access class must be confirmed manually.", status: "needs-manual-work" },
    { id: "DEP-009", item: "Consent, ethics, and data protection release approval remain manual gates.", status: "needs-manual-work" }
  ];

  const blockedItems = depositChecklist.filter((item) => item.status === "blocked");
  const readyForRepositoryDeposit = dataPublicationReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-1.119.0",
    generatedAt: new Date().toISOString(),
    readyForRepositoryDeposit,
    sourceEmpiricalDataPublicationPackage: dataPublicationPath,
    sourceEmpiricalDataPublicationDecision: dataPublicationDecisionPath,
    observedRows,
    conditionsObserved,
    manifestItems,
    codebookFields,
    sourceManualWorkRemaining: manualWork,
    repositoryMetadata,
    repositoryTargets,
    depositFiles,
    accessPlan,
    citationText,
    depositChecklist,
    recommendedNextStep: readyForRepositoryDeposit
      ? "select repository target, confirm access classes, deposit public files, and add DOI/final repository URL"
      : "complete empirical data publication package before repository deposit"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-repository-deposit-package-decision-1.119.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForRepositoryDeposit ? "pilot-empirical-repository-deposit-package-ready" : "pilot-empirical-repository-deposit-package-blocked",
    readyForRepositoryDeposit,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: depositChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    depositFiles: depositFiles.length,
    publicFiles: depositFiles.filter((file) => file.access === "public").length,
    restrictedFiles: depositFiles.filter((file) => file.access !== "public").length,
    repositoryTargets: repositoryTargets.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const metadataMd = [
    "# SODPUB Pilot Empirical Repository Deposit Metadata",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    `Title: ${repositoryMetadata.title}`,
    "",
    "## Description",
    "",
    repositoryMetadata.description,
    "",
    "## Keywords",
    "",
    ...repositoryMetadata.keywords.map((keyword) => `- ${keyword}`),
    "",
    "## Access rights",
    "",
    repositoryMetadata.accessRights,
    "",
    "## Citation",
    "",
    citationText,
    "",
    "## Repository targets",
    "",
    ...repositoryTargets.map((target) => `- ${target.id}: ${target.name}; ${target.fit}; ${target.status}`),
    ""
  ].join("\n");

  const accessMd = [
    "# SODPUB Pilot Empirical Access Plan",
    "",
    ...accessPlan.map((item) => `- ${item.id}: ${item.class}; files=${item.files}; rule=${item.rule}`),
    "",
    "## Manual gates",
    "",
    "- Confirm anonymization.",
    "- Confirm consent scope.",
    "- Confirm ethics/data protection requirements.",
    "- Confirm repository access class before public release.",
    ""
  ].join("\n");

  const fileRows = [
    ["id", "artifact", "exists", "category", "access", "publishRecommendation", "sizeBytes"],
    ...depositFiles.map((file) => [file.id, file.artifact, String(file.exists), file.category, file.access, file.publishRecommendation, String(file.sizeBytes)])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...depositChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-repository-deposit-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-repository-deposit-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-repository-metadata.md"), metadataMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-repository-access-plan.md"), accessMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-deposit-file-inventory.csv"), fileRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-repository-deposit-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForRepositoryDeposit) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
