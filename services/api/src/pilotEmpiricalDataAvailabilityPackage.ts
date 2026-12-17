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

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-data-availability-package"));

  const depositPath = path.join(dataDir, "pilot-empirical-repository-deposit-package", "pilot-empirical-repository-deposit-package.json");
  const depositDecisionPath = path.join(dataDir, "pilot-empirical-repository-deposit-package", "pilot-empirical-repository-deposit-package-decision.json");
  const metadataPath = path.join(dataDir, "pilot-empirical-repository-deposit-package", "pilot-empirical-repository-metadata.md");
  const accessPlanPath = path.join(dataDir, "pilot-empirical-repository-deposit-package", "pilot-empirical-repository-access-plan.md");
  const inventoryPath = path.join(dataDir, "pilot-empirical-repository-deposit-package", "pilot-empirical-deposit-file-inventory.csv");

  const depositPackage = await readJson<GenericObject>(depositPath);
  const depositDecision = await readJson<GenericObject>(depositDecisionPath);
  const metadataText = await readText(metadataPath);
  const accessPlanText = await readText(accessPlanPath);
  const inventoryText = await readText(inventoryPath);

  const depositReady = textAt(depositDecision, "decision") === "pilot-empirical-repository-deposit-package-ready" && boolAt(depositDecision, "readyForRepositoryDeposit");
  const publicFiles = numberAt(depositDecision, "publicFiles") ?? 0;
  const restrictedFiles = numberAt(depositDecision, "restrictedFiles") ?? 0;
  const repositoryTargets = numberAt(depositDecision, "repositoryTargets") ?? 0;
  const repositoryMetadata = typeof depositPackage?.repositoryMetadata === "object" && depositPackage.repositoryMetadata !== null ? depositPackage.repositoryMetadata as GenericObject : {};
  const citationText = textAt(depositPackage, "citationText") || "Dataset citation to be completed after repository DOI assignment.";
  const accessPlan = arrayAt(depositPackage, "accessPlan") as Array<GenericObject>;
  const depositFiles = arrayAt(depositPackage, "depositFiles") as Array<GenericObject>;

  const dataAvailabilityStatement = {
    schemaVersion: "sodpub-pilot-empirical-data-availability-statement-1.120.0",
    concise: "The empirical pilot data package, aggregated KPI summaries, codebook, replication instructions, and claims guard are prepared for repository deposit. Public release of raw run-level measurement data is subject to anonymization, consent, ethics, and data protection checks.",
    withDoiPlaceholder: "The empirical pilot data and reproducibility package will be deposited in a public research data repository. Aggregated summaries and documentation are intended for public release. Raw run-level measurement data will be public only after anonymization, consent, ethics, and data protection review. DOI and repository URL will be added after deposit.",
    restrictedDataVersion: "Aggregated KPI summaries, codebook, replication instructions, result tables, and claims guards are available as supplementary materials. Raw run-level measurement data are restricted until anonymization and release approval are complete.",
    dissertationVersion: "For dissertation archiving, the empirical pilot materials are separated into public documentation and restricted run-level data. This separation preserves reproducibility while respecting consent, anonymization, and data protection constraints."
  };

  const supplementaryMaterials = [
    { id: "SUPP-001", material: "Empirical data codebook", access: "public", include: metadataText !== null },
    { id: "SUPP-002", material: "Replication README", access: "public", include: metadataText !== null },
    { id: "SUPP-003", material: "Aggregated KPI summary", access: "public", include: publicFiles > 0 },
    { id: "SUPP-004", material: "Claims guard", access: "public", include: publicFiles > 0 },
    { id: "SUPP-005", material: "Run-level measurement data", access: restrictedFiles > 0 ? "restricted" : "public-if-approved", include: true },
    { id: "SUPP-006", material: "Repository metadata and access plan", access: "public", include: metadataText !== null && accessPlanText !== null },
    { id: "SUPP-007", material: "Anonymization checklist", access: "internal-review-or-public-summary", include: true }
  ];

  const datasetCitationSnippets = [
    {
      id: "CITE-001",
      style: "plain",
      text: citationText
    },
    {
      id: "CITE-002",
      style: "paper-data-availability",
      text: "The supplementary empirical data package should be cited together with the SODPUB software release and the associated paper or dissertation chapter."
    },
    {
      id: "CITE-003",
      style: "repository-placeholder",
      text: `Repository target remains to be selected from ${repositoryTargets} prepared target options; DOI and final URL are pending.`
    }
  ];

  const reviewerAccessNote = [
    "Reviewer access can be provided through a private repository link, restricted repository review URL, or anonymized supplementary archive.",
    "Reviewers should receive public documentation, aggregated KPI summaries, codebook, replication instructions, and claims guard.",
    "Raw run-level measurement data should only be shared when anonymization, consent, ethics, and data protection checks permit it.",
    "If raw rows cannot be shared during review, provide an aggregated KPI table plus a statement explaining the restriction."
  ];

  const availabilityChecks = [
    { id: "AVAIL-001", item: "Repository deposit package is ready.", status: depositReady ? "ready" : "blocked" },
    { id: "AVAIL-002", item: "Repository metadata text is available.", status: metadataText !== null ? "ready" : "blocked" },
    { id: "AVAIL-003", item: "Access plan text is available.", status: accessPlanText !== null ? "ready" : "blocked" },
    { id: "AVAIL-004", item: "Deposit file inventory is available.", status: inventoryText !== null ? "ready" : "blocked" },
    { id: "AVAIL-005", item: "At least one public file is planned.", status: publicFiles > 0 ? "ready" : "blocked" },
    { id: "AVAIL-006", item: "Data availability statement variants are generated.", status: "ready" },
    { id: "AVAIL-007", item: "DOI and final repository URL must be inserted after deposit.", status: "needs-manual-work" },
    { id: "AVAIL-008", item: "Reviewer access mode must be chosen manually for the target venue.", status: "needs-manual-work" },
    { id: "AVAIL-009", item: "Raw-data sharing wording must be manually checked against consent and data protection status.", status: "needs-manual-work" }
  ];

  const blockedItems = availabilityChecks.filter((item) => item.status === "blocked");
  const readyForDataAvailabilityStatement = depositReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-data-availability-package-1.120.0",
    generatedAt: new Date().toISOString(),
    readyForDataAvailabilityStatement,
    sourceRepositoryDepositPackage: depositPath,
    sourceRepositoryDepositDecision: depositDecisionPath,
    title: textAt(repositoryMetadata, "title") || "SODPUB Pilot Empirical Study Data and Reproducibility Package",
    publicFiles,
    restrictedFiles,
    repositoryTargets,
    dataAvailabilityStatement,
    supplementaryMaterials,
    datasetCitationSnippets,
    reviewerAccessNote,
    accessPlanSummary: accessPlan.map((item) => ({
      id: textAt(item, "id"),
      class: textAt(item, "class"),
      files: numberAt(item, "files"),
      rule: textAt(item, "rule")
    })),
    depositFileSummary: depositFiles.map((file) => ({
      id: textAt(file, "id"),
      artifact: textAt(file, "artifact"),
      access: textAt(file, "access"),
      exists: boolAt(file, "exists")
    })),
    availabilityChecks,
    recommendedNextStep: readyForDataAvailabilityStatement
      ? "insert the concise data availability statement into the paper and replace DOI/repository placeholders after deposit"
      : "complete repository deposit package outputs before writing the data availability statement"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-data-availability-package-decision-1.120.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForDataAvailabilityStatement ? "pilot-empirical-data-availability-package-ready" : "pilot-empirical-data-availability-package-blocked",
    readyForDataAvailabilityStatement,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: availabilityChecks.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    publicFiles,
    restrictedFiles,
    supplementaryMaterials: supplementaryMaterials.length,
    citationSnippets: datasetCitationSnippets.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const statementMd = [
    "# SODPUB Pilot Empirical Data Availability Statement",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Concise statement",
    "",
    dataAvailabilityStatement.concise,
    "",
    "## DOI placeholder version",
    "",
    dataAvailabilityStatement.withDoiPlaceholder,
    "",
    "## Restricted-data version",
    "",
    dataAvailabilityStatement.restrictedDataVersion,
    "",
    "## Dissertation version",
    "",
    dataAvailabilityStatement.dissertationVersion,
    ""
  ].join("\n");

  const citationMd = [
    "# SODPUB Pilot Dataset Citation Snippets",
    "",
    ...datasetCitationSnippets.flatMap((snippet) => [`## ${snippet.id}: ${snippet.style}`, "", snippet.text, ""]),
    ""
  ].join("\n");

  const reviewerMd = [
    "# SODPUB Pilot Reviewer Access Note",
    "",
    ...reviewerAccessNote.map((item) => `- ${item}`),
    "",
    "## Access classes",
    "",
    ...accessPlan.map((item) => `- ${textAt(item, "class")}: ${textAt(item, "rule")}`),
    ""
  ].join("\n");

  const supplementaryRows = [
    ["id", "material", "access", "include"],
    ...supplementaryMaterials.map((item) => [item.id, item.material, item.access, String(item.include)])
  ];

  const checkRows = [
    ["id", "item", "status"],
    ...availabilityChecks.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-data-availability-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-data-availability-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-data-availability-statement.md"), statementMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-dataset-citation-snippets.md"), citationMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-reviewer-access-note.md"), reviewerMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-supplementary-materials-checklist.csv"), supplementaryRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-data-availability-checklist.csv"), checkRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForDataAvailabilityStatement) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
