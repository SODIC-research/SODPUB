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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "research-core-distribution-package"));

  const extractionPath = path.join(dataDir, "research-core-extraction-package", "research-core-extraction-package.json");
  const extractionDecisionPath = path.join(dataDir, "research-core-extraction-package", "research-core-extraction-decision.json");
  const extractionMdPath = path.join(dataDir, "research-core-extraction-package", "research-core-extraction.md");
  const scriptSetPath = path.join(dataDir, "research-core-extraction-package", "research-core-script-set.csv");
  const artifactSetPath = path.join(dataDir, "research-core-extraction-package", "research-core-artifact-set.csv");
  const boundaryPath = path.join(dataDir, "research-core-extraction-package", "operational-support-boundary.csv");
  const dissertationTablePath = path.join(dataDir, "research-core-extraction-package", "dissertation-architecture-table.csv");
  const checklistPath = path.join(dataDir, "research-core-extraction-package", "research-core-extraction-checklist.csv");

  const extraction = await readJson<GenericObject>(extractionPath);
  const extractionDecision = await readJson<GenericObject>(extractionDecisionPath);
  const extractionMd = await readText(extractionMdPath);
  const scriptSet = await readText(scriptSetPath);
  const artifactSet = await readText(artifactSetPath);
  const boundary = await readText(boundaryPath);
  const dissertationTable = await readText(dissertationTablePath);
  const checklist = await readText(checklistPath);

  const extractionReady = textAt(extractionDecision, "decision") === "research-core-extraction-package-ready" && boolAt(extractionDecision, "readyForResearchCoreUse");
  const coreComponents = numberAt(extractionDecision, "coreComponents") ?? 0;
  const coreScripts = numberAt(extractionDecision, "coreScripts") ?? 0;
  const coreArtifacts = numberAt(extractionDecision, "coreArtifacts") ?? 0;
  const operationalBoundaryItems = numberAt(extractionDecision, "operationalBoundaryItems") ?? 0;
  const dissertationRows = numberAt(extractionDecision, "dissertationRows") ?? 0;
  const extractionChecks = numberAt(extractionDecision, "extractionChecks") ?? 0;
  const version = textAt(extraction, "version") || "unknown";

  const distributionManifest = [
    { id: "DIST-001", file: "research-core-bundle-readme.md", purpose: "human-readable reviewer and dissertation entry point", audience: "reviewers, supervisors, dissertation committee" },
    { id: "DIST-002", file: "research-core-distribution-manifest.csv", purpose: "machine-readable list of distributed core materials", audience: "reviewers and maintainers" },
    { id: "DIST-003", file: "research-core-architecture-table.csv", purpose: "compact Research Core architecture table", audience: "paper and dissertation writing" },
    { id: "DIST-004", file: "research-core-reproducibility-commands.csv", purpose: "minimal command set for rebuilding and checking the core", audience: "reviewers and reproducibility checks" },
    { id: "DIST-005", file: "research-core-operational-support-boundary.md", purpose: "clear explanation of excluded lifecycle support layers", audience: "reviewers and dissertation appendix" },
    { id: "DIST-006", file: "research-core-distribution-checklist.csv", purpose: "readiness checklist for the distribution bundle", audience: "maintainers" }
  ];

  const architectureTable = [
    { id: "ARCHCORE-001", layer: "Execution Core", researchRole: "models executable publishing workflow behavior", includeInMainText: true },
    { id: "ARCHCORE-002", layer: "Evidence and Readiness Core", researchRole: "creates evidence packages, readiness contracts, and validation gates", includeInMainText: true },
    { id: "ARCHCORE-003", layer: "Empirical Evaluation Core", researchRole: "supports pilot evaluation, reporting, reproducibility, and claim control", includeInMainText: true },
    { id: "ARCHCORE-004", layer: "Operational Lifecycle Support", researchRole: "supports submission, publication, impact, and stewardship operations", includeInMainText: false }
  ];

  const reproducibilityCommands = [
    { id: "CMD-001", command: "npm install", purpose: "install workspace dependencies", expectedOutcome: "dependency tree is installed without vulnerabilities reported by npm audit" },
    { id: "CMD-002", command: "npm run build", purpose: "compile core, API, worker, and frontend packages", expectedOutcome: "all TypeScript packages and frontend build complete" },
    { id: "CMD-003", command: "npm run doctor", purpose: "run environment and core readiness diagnostics", expectedOutcome: "doctor result passed=true" },
    { id: "CMD-004", command: "npm run research -- system:full-readiness-report", purpose: "generate full-system consolidation report", expectedOutcome: "full-system-readiness-report-ready" },
    { id: "CMD-005", command: "npm run research -- system:architecture-narrative-package", purpose: "generate architecture narrative artifacts", expectedOutcome: "architecture-narrative-package-ready" },
    { id: "CMD-006", command: "npm run research -- system:research-core-extraction-package", purpose: "extract paper/dissertation Research Core", expectedOutcome: "research-core-extraction-package-ready" },
    { id: "CMD-007", command: "npm run research -- system:research-core-distribution-package", purpose: "generate compact Research Core distribution bundle", expectedOutcome: "research-core-distribution-package-ready" }
  ];

  const distributionChecklist = [
    { id: "RCDIST-001", item: "Research Core extraction package is ready.", status: extractionReady ? "ready" : "blocked" },
    { id: "RCDIST-002", item: "Research Core extraction Markdown is available.", status: extractionMd !== null ? "ready" : "blocked" },
    { id: "RCDIST-003", item: "Research Core script set is available.", status: scriptSet !== null && coreScripts >= 5 ? "ready" : "blocked" },
    { id: "RCDIST-004", item: "Research Core artifact set is available.", status: artifactSet !== null && coreArtifacts >= 7 ? "ready" : "blocked" },
    { id: "RCDIST-005", item: "Operational support boundary is available.", status: boundary !== null && operationalBoundaryItems >= 4 ? "ready" : "blocked" },
    { id: "RCDIST-006", item: "Dissertation architecture table is available.", status: dissertationTable !== null && dissertationRows >= 5 ? "ready" : "blocked" },
    { id: "RCDIST-007", item: "Research Core extraction checklist is available.", status: checklist !== null && extractionChecks >= 10 ? "ready" : "blocked" },
    { id: "RCDIST-008", item: "Distribution manifest is generated.", status: distributionManifest.length >= 6 ? "ready" : "blocked" },
    { id: "RCDIST-009", item: "Reproducibility command set is generated.", status: reproducibilityCommands.length >= 7 ? "ready" : "blocked" },
    { id: "RCDIST-010", item: "Final bundle wording should be checked manually before sharing.", status: "needs-manual-work" }
  ];

  const blockedItems = distributionChecklist.filter((item) => item.status === "blocked");
  const readyForResearchCoreDistribution = extractionReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-research-core-distribution-package-1.134.0",
    generatedAt: new Date().toISOString(),
    readyForResearchCoreDistribution,
    sourceResearchCoreExtractionPackage: extractionPath,
    sourceResearchCoreExtractionDecision: extractionDecisionPath,
    version,
    distributionManifest,
    architectureTable,
    reproducibilityCommands,
    distributionChecklist,
    recommendedNextStep: readyForResearchCoreDistribution
      ? "use the Research Core distribution bundle as the compact reviewer, paper, and dissertation architecture package"
      : "complete the Research Core extraction package before creating a distribution bundle"
  };

  const decisionOut = {
    schemaVersion: "sodpub-research-core-distribution-package-decision-1.134.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForResearchCoreDistribution ? "research-core-distribution-package-ready" : "research-core-distribution-package-blocked",
    readyForResearchCoreDistribution,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: distributionChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    coreComponents,
    distributionFiles: distributionManifest.length,
    architectureRows: architectureTable.length,
    reproducibilityCommands: reproducibilityCommands.length,
    distributionChecks: distributionChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const bundleReadme = [
    "# SODPUB Research Core Bundle",
    "",
    `Version: ${version}`,
    "",
    "## Purpose",
    "",
    "This bundle contains the compact, reviewer-facing Research Core view of SODPUB. It should be used for papers and dissertation chapters when the complete lifecycle-support architecture would be too large.",
    "",
    "## Research Core",
    "",
    "The Research Core consists of Execution Core, Evidence and Readiness Core, and Empirical Evaluation Core. These layers explain the scientific contribution: executable publishing workflows, auditability through evidence packages, validation and readiness gates, and empirical evaluation support.",
    "",
    "## Operational Support boundary",
    "",
    "Submission, review-response, camera-ready, publication-release, impact, and long-term stewardship layers are Operational Support. They are useful infrastructure but should not be presented as the minimal scientific core.",
    "",
    "## Reproducibility commands",
    "",
    ...reproducibilityCommands.map((row) => `- ${row.id}: \`${row.command}\` - ${row.purpose}`),
    "",
    "## Distributed files",
    "",
    ...distributionManifest.map((row) => `- ${row.file}: ${row.purpose}`),
    ""
  ].join("\n");

  const boundaryMd = [
    "# Research Core Operational Support Boundary",
    "",
    "Operational Support is intentionally separated from the Research Core.",
    "",
    "## Excluded from the main Research Core",
    "",
    "- Manuscript and submission support",
    "- Review response and camera-ready support",
    "- Publication and impact support",
    "- Long-term stewardship support",
    "",
    "## Rationale",
    "",
    "These areas are valuable for managing the lifecycle of a research artifact, but they are not required to explain the minimal SODPUB research contribution. They should be placed in appendices, implementation notes, sustainability sections, or future-work discussions unless a specific paper needs them as evidence.",
    ""
  ].join("\n");

  const writeCsv = async (fileName: string, rows: unknown[][]) => {
    await writeFile(path.join(outputDir, fileName), rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "research-core-distribution-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-distribution-decision.json"), JSON.stringify(decisionOut, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-bundle-readme.md"), bundleReadme, "utf-8");
  await writeFile(path.join(outputDir, "research-core-operational-support-boundary.md"), boundaryMd, "utf-8");

  await writeCsv("research-core-distribution-manifest.csv", [
    ["id", "file", "purpose", "audience"],
    ...distributionManifest.map((row) => [row.id, row.file, row.purpose, row.audience])
  ]);
  await writeCsv("research-core-architecture-table.csv", [
    ["id", "layer", "researchRole", "includeInMainText"],
    ...architectureTable.map((row) => [row.id, row.layer, row.researchRole, String(row.includeInMainText)])
  ]);
  await writeCsv("research-core-reproducibility-commands.csv", [
    ["id", "command", "purpose", "expectedOutcome"],
    ...reproducibilityCommands.map((row) => [row.id, row.command, row.purpose, row.expectedOutcome])
  ]);
  await writeCsv("research-core-distribution-checklist.csv", [
    ["id", "item", "status"],
    ...distributionChecklist.map((row) => [row.id, row.item, row.status])
  ]);

  console.log(JSON.stringify(decisionOut, null, 2));
  if (!readyForResearchCoreDistribution) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
