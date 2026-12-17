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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-manuscript-integration-package"));

  const availabilityPath = path.join(dataDir, "pilot-empirical-data-availability-package", "pilot-empirical-data-availability-package.json");
  const availabilityDecisionPath = path.join(dataDir, "pilot-empirical-data-availability-package", "pilot-empirical-data-availability-package-decision.json");
  const statementPath = path.join(dataDir, "pilot-empirical-data-availability-package", "pilot-data-availability-statement.md");
  const citationPath = path.join(dataDir, "pilot-empirical-data-availability-package", "pilot-dataset-citation-snippets.md");
  const reviewerPath = path.join(dataDir, "pilot-empirical-data-availability-package", "pilot-reviewer-access-note.md");
  const supplementaryPath = path.join(dataDir, "pilot-empirical-data-availability-package", "pilot-supplementary-materials-checklist.csv");
  const reportDraftPath = path.join(dataDir, "pilot-empirical-results-reporting-package", "pilot-empirical-results-report-draft.md");
  const resultTablePath = path.join(dataDir, "pilot-empirical-results-reporting-package", "pilot-empirical-paper-result-table.csv");
  const claimsGuardPath = path.join(dataDir, "pilot-empirical-results-reporting-package", "pilot-empirical-claims-guard.csv");

  const availabilityPackage = await readJson<GenericObject>(availabilityPath);
  const availabilityDecision = await readJson<GenericObject>(availabilityDecisionPath);
  const statementText = await readText(statementPath);
  const citationText = await readText(citationPath);
  const reviewerText = await readText(reviewerPath);
  const supplementaryText = await readText(supplementaryPath);
  const reportDraftText = await readText(reportDraftPath);
  const resultTableText = await readText(resultTablePath);
  const claimsGuardText = await readText(claimsGuardPath);

  const availabilityReady = textAt(availabilityDecision, "decision") === "pilot-empirical-data-availability-package-ready" && boolAt(availabilityDecision, "readyForDataAvailabilityStatement");
  const publicFiles = numberAt(availabilityDecision, "publicFiles") ?? 0;
  const restrictedFiles = numberAt(availabilityDecision, "restrictedFiles") ?? 0;
  const supplementaryMaterials = numberAt(availabilityDecision, "supplementaryMaterials") ?? 0;
  const citationSnippets = numberAt(availabilityDecision, "citationSnippets") ?? 0;
  const statements = typeof availabilityPackage?.dataAvailabilityStatement === "object" && availabilityPackage.dataAvailabilityStatement !== null ? availabilityPackage.dataAvailabilityStatement as GenericObject : {};
  const supplements = arrayAt(availabilityPackage, "supplementaryMaterials") as Array<GenericObject>;

  const manuscriptSections = [
    {
      id: "MANU-SEC-001",
      section: "Methods: empirical pilot setup",
      source: "empirical execution and analysis packages",
      insertion: "Describe the three publishing conditions, run matrix, primary KPIs, and overclaim boundary."
    },
    {
      id: "MANU-SEC-002",
      section: "Results: empirical pilot observations",
      source: reportDraftPath,
      insertion: "Insert descriptive KPI result table and narrative. Keep wording at pilot-observation level unless stronger inference is justified."
    },
    {
      id: "MANU-SEC-003",
      section: "Discussion: workflow evidence contribution",
      source: "results reporting claims guard and limitations",
      insertion: "Discuss process completeness, evidence completeness, transparency, workload trade-offs, and remaining connector or organizational bottlenecks."
    },
    {
      id: "MANU-SEC-004",
      section: "Data availability",
      source: statementPath,
      insertion: textAt(statements, "concise") || "Insert generated data availability statement."
    },
    {
      id: "MANU-SEC-005",
      section: "Supplementary materials",
      source: supplementaryPath,
      insertion: "List public supplementary artifacts and explain restricted raw data handling."
    }
  ];

  const resultsSection = [
    "# SODPUB Empirical Results Manuscript Insert",
    "",
    "## Results",
    "",
    reportDraftText ?? "Result draft is not available.",
    "",
    "## Table integration note",
    "",
    "Insert the generated empirical paper result table after the first results paragraph. Keep table notes explicit about descriptive pilot interpretation.",
    "",
    "## Claims boundary",
    "",
    claimsGuardText ?? "Claims guard is not available.",
    ""
  ].join("\n");

  const methodsAvailabilityInsert = [
    "# SODPUB Methods and Data Availability Manuscript Insert",
    "",
    "## Methods addendum",
    "",
    "The empirical evaluation should be described as a pilot study that compares workflow-driven evidence generation against ad hoc and portal-native publishing conditions. The text should report the number of analyzed runs, participating organizations, condition coverage, missing-data handling, and validity boundaries.",
    "",
    "## Data availability",
    "",
    textAt(statements, "concise") || "The empirical pilot data package is prepared for repository deposit. Raw run-level measurement data remain subject to anonymization, consent, ethics, and data protection checks.",
    "",
    "## Reviewer access",
    "",
    reviewerText ?? "Reviewer access note is not available.",
    "",
    "## Dataset citation",
    "",
    citationText ?? "Dataset citation snippets are not available.",
    ""
  ].join("\n");

  const tableAndSupplementMap = [
    {
      id: "MAP-001",
      manuscriptTarget: "Table 1",
      artifact: path.relative(dataDir, resultTablePath),
      purpose: "condition-level KPI result table",
      status: resultTableText !== null ? "ready" : "blocked"
    },
    {
      id: "MAP-002",
      manuscriptTarget: "Supplement S1",
      artifact: path.relative(dataDir, statementPath),
      purpose: "data availability statement variants",
      status: statementText !== null ? "ready" : "blocked"
    },
    {
      id: "MAP-003",
      manuscriptTarget: "Supplement S2",
      artifact: path.relative(dataDir, supplementaryPath),
      purpose: "supplementary material inventory",
      status: supplementaryText !== null ? "ready" : "blocked"
    },
    {
      id: "MAP-004",
      manuscriptTarget: "Supplement S3",
      artifact: path.relative(dataDir, claimsGuardPath),
      purpose: "claims guard and overclaim control",
      status: claimsGuardText !== null ? "ready" : "blocked"
    },
    {
      id: "MAP-005",
      manuscriptTarget: "Reviewer-only note",
      artifact: path.relative(dataDir, reviewerPath),
      purpose: "reviewer access explanation",
      status: reviewerText !== null ? "ready" : "blocked"
    }
  ];

  const integrationChecklist = [
    { id: "INT-001", item: "Data availability package is ready.", status: availabilityReady ? "ready" : "blocked" },
    { id: "INT-002", item: "Result report draft is available.", status: reportDraftText !== null ? "ready" : "blocked" },
    { id: "INT-003", item: "Result table CSV is available.", status: resultTableText !== null ? "ready" : "blocked" },
    { id: "INT-004", item: "Claims guard is available.", status: claimsGuardText !== null ? "ready" : "blocked" },
    { id: "INT-005", item: "Data availability statement is available.", status: statementText !== null ? "ready" : "blocked" },
    { id: "INT-006", item: "Supplementary materials checklist is available.", status: supplementaryMaterials > 0 && supplementaryText !== null ? "ready" : "blocked" },
    { id: "INT-007", item: "Dataset citation snippets are available.", status: citationSnippets > 0 && citationText !== null ? "ready" : "blocked" },
    { id: "INT-008", item: "Manual venue-specific formatting remains required.", status: "needs-manual-work" },
    { id: "INT-009", item: "Final DOI and repository URL placeholders must be replaced after deposit.", status: "needs-manual-work" },
    { id: "INT-010", item: "Final empirical wording must be manually checked against actual executed study design.", status: "needs-manual-work" }
  ];

  const blockedItems = integrationChecklist.filter((item) => item.status === "blocked");
  const readyForManuscriptIntegration = availabilityReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-1.121.0",
    generatedAt: new Date().toISOString(),
    readyForManuscriptIntegration,
    sourceDataAvailabilityPackage: availabilityPath,
    sourceDataAvailabilityDecision: availabilityDecisionPath,
    publicFiles,
    restrictedFiles,
    supplementaryMaterials,
    citationSnippets,
    manuscriptSections,
    tableAndSupplementMap,
    supplementaryMaterialSummary: supplements.map((item) => ({
      id: textAt(item, "id"),
      material: textAt(item, "material"),
      access: textAt(item, "access"),
      include: boolAt(item, "include")
    })),
    integrationChecklist,
    recommendedNextStep: readyForManuscriptIntegration
      ? "copy the generated manuscript inserts into the paper or dissertation and replace DOI/repository placeholders after deposit"
      : "complete data availability, result report, and supplementary artifacts before manuscript integration"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-manuscript-integration-package-decision-1.121.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForManuscriptIntegration ? "pilot-empirical-manuscript-integration-package-ready" : "pilot-empirical-manuscript-integration-package-blocked",
    readyForManuscriptIntegration,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: integrationChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    manuscriptSections: manuscriptSections.length,
    mappedArtifacts: tableAndSupplementMap.length,
    publicFiles,
    restrictedFiles,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const overviewMd = [
    "# SODPUB Empirical Manuscript Integration Overview",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    "## Manuscript section map",
    "",
    ...manuscriptSections.map((section) => `- ${section.id}: ${section.section}. Source: ${section.source}. ${section.insertion}`),
    "",
    "## Supplementary material summary",
    "",
    ...supplements.map((item) => `- ${textAt(item, "id")}: ${textAt(item, "material")} (${textAt(item, "access")})`),
    ""
  ].join("\n");

  const mapRows = [
    ["id", "manuscriptTarget", "artifact", "purpose", "status"],
    ...tableAndSupplementMap.map((item) => [item.id, item.manuscriptTarget, item.artifact, item.purpose, item.status])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...integrationChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-manuscript-integration-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-manuscript-integration-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-manuscript-integration-overview.md"), overviewMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-manuscript-results-section.md"), resultsSection, "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-methods-data-availability-insert.md"), methodsAvailabilityInsert, "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-tables-and-supplements-map.csv"), mapRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-manuscript-integration-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForManuscriptIntegration) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
