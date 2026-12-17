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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "research-core-extraction-package"));

  const narrativePath = path.join(dataDir, "architecture-narrative-package", "architecture-narrative-package.json");
  const narrativeDecisionPath = path.join(dataDir, "architecture-narrative-package", "architecture-narrative-decision.json");
  const narrativeMdPath = path.join(dataDir, "architecture-narrative-package", "architecture-narrative.md");
  const diagramPath = path.join(dataDir, "architecture-narrative-package", "architecture-layer-diagram.mmd");
  const methodsPath = path.join(dataDir, "architecture-narrative-package", "methods-text-blocks.md");
  const appendixPath = path.join(dataDir, "architecture-narrative-package", "operational-support-appendix.md");
  const fullReportPath = path.join(dataDir, "full-system-readiness-report", "full-system-readiness-report.json");
  const scriptInventoryPath = path.join(dataDir, "full-system-readiness-report", "script-inventory-grouped.csv");
  const artifactReviewPath = path.join(dataDir, "full-system-readiness-report", "dead-or-support-only-artifacts.csv");
  const minimalPipelinePath = path.join(dataDir, "full-system-readiness-report", "minimal-research-pipeline.md");

  const narrative = await readJson<GenericObject>(narrativePath);
  const narrativeDecision = await readJson<GenericObject>(narrativeDecisionPath);
  const fullReport = await readJson<GenericObject>(fullReportPath);
  const narrativeMd = await readText(narrativeMdPath);
  const diagram = await readText(diagramPath);
  const methods = await readText(methodsPath);
  const appendix = await readText(appendixPath);
  const scriptInventory = await readText(scriptInventoryPath);
  const artifactReview = await readText(artifactReviewPath);
  const minimalPipeline = await readText(minimalPipelinePath);

  const narrativeReady = textAt(narrativeDecision, "decision") === "architecture-narrative-package-ready" && boolAt(narrativeDecision, "readyForArchitectureNarrativeUse");
  const architectureLayers = numberAt(narrative, "architectureLayers") ?? 0;
  const narrativeSections = numberAt(narrativeDecision, "narrativeSections") ?? 0;
  const reviewerBlocks = numberAt(narrativeDecision, "reviewerExplanationBlocks") ?? 0;
  const minimalSteps = numberAt(narrative, "minimalResearchPipelineSteps") ?? 0;
  const version = textAt(narrative, "version") || textAt(fullReport, "version") || "unknown";

  const coreComponents = [
    { id: "RCORE-001", component: "Execution Core", include: true, reason: "contains workflow execution and orchestration concepts needed for the scientific contribution", dissertationSection: "System Architecture" },
    { id: "RCORE-002", component: "Evidence and Readiness Core", include: true, reason: "contains evidence package, validator, contracts, and readiness gates", dissertationSection: "Auditability and Reproducibility" },
    { id: "RCORE-003", component: "Empirical Evaluation Core", include: true, reason: "contains pilot evaluation, reports, claim guards, and reproducibility materials", dissertationSection: "Evaluation Design" },
    { id: "RCORE-004", component: "Operational Lifecycle Support", include: false, reason: "supports submission, review, publication, impact, and stewardship but is not necessary for the minimal research contribution", dissertationSection: "Appendix or Implementation Notes" }
  ];

  const coreScriptSet = [
    { id: "SCRIPT-CORE-001", script: "npm run build", group: "core-quality", use: "compile monorepo and generated contracts", required: true },
    { id: "SCRIPT-CORE-002", script: "npm run doctor", group: "core-quality", use: "check core system health and readiness prerequisites", required: true },
    { id: "SCRIPT-CORE-003", script: "npm run research -- system:full-readiness-report", group: "architecture-consolidation", use: "generate full-system architecture map and minimal research pipeline", required: true },
    { id: "SCRIPT-CORE-004", script: "npm run research -- system:architecture-narrative-package", group: "architecture-consolidation", use: "generate architecture narrative and diagram material", required: true },
    { id: "SCRIPT-CORE-005", script: "npm run research -- system:research-core-extraction-package", group: "research-core-extraction", use: "extract paper/dissertation-facing research core package", required: true }
  ];

  const coreArtifactSet = [
    { id: "ART-CORE-001", artifact: "packages/core/src/pipeline.ts", role: "pipeline composition and evidence writing", classification: "Research Core" },
    { id: "ART-CORE-002", artifact: "packages/core/src/evidence.ts", role: "evidence package definition and manifest structure", classification: "Research Core" },
    { id: "ART-CORE-003", artifact: "packages/core/src/evidenceValidator.ts", role: "evidence completeness and consistency validation", classification: "Research Core" },
    { id: "ART-CORE-004", artifact: "packages/core/src/doctor.ts", role: "environment and readiness diagnostics", classification: "Research Core" },
    { id: "ART-CORE-005", artifact: "services/api/src/routes/readinessArtifactsRouter.ts", role: "readiness artifact exposure through API route groups", classification: "Research Core" },
    { id: "ART-CORE-006", artifact: "data/full-system-readiness-report/minimal-research-pipeline.md", role: "minimal paper/dissertation pipeline description", classification: "Research Core" },
    { id: "ART-CORE-007", artifact: "data/architecture-narrative-package/architecture-narrative.md", role: "paper/dissertation architecture narrative", classification: "Research Core" }
  ];

  const operationalBoundary = [
    { id: "BOUND-001", supportArea: "Manuscript and submission support", treatment: "appendix", reason: "useful for preparing papers but not required to explain SODPUB's core research mechanism" },
    { id: "BOUND-002", supportArea: "Review response and camera-ready support", treatment: "appendix", reason: "depends on actual review outcomes and venue-specific requirements" },
    { id: "BOUND-003", supportArea: "Publication and impact support", treatment: "appendix or future work", reason: "must not imply real publication, citation, indexing, or usage evidence without observation" },
    { id: "BOUND-004", supportArea: "Long-term stewardship support", treatment: "appendix or sustainability section", reason: "important for maintenance but outside the minimal empirical contribution" }
  ];

  const dissertationArchitectureTable = [
    { id: "DISS-001", chapterArea: "Motivation", include: "SODPUB as response to heterogeneous and weakly auditable open data publishing practices", evidenceSource: "architecture-narrative.md" },
    { id: "DISS-002", chapterArea: "Conceptual architecture", include: "Research Core with Execution, Evidence/Readiness, and Empirical Evaluation layers", evidenceSource: "architecture-layer-diagram.mmd" },
    { id: "DISS-003", chapterArea: "Implementation", include: "pipeline, evidence manifest, validator, doctor, and readiness API route groups", evidenceSource: "core artifact set" },
    { id: "DISS-004", chapterArea: "Evaluation", include: "minimal research pipeline and empirical evaluation artifacts", evidenceSource: "minimal-research-pipeline.md" },
    { id: "DISS-005", chapterArea: "Limitations", include: "Operational Support is intentionally separated and does not imply completed publication or impact events", evidenceSource: "operational-support-appendix.md" }
  ];

  const extractionChecklist = [
    { id: "EXTRACT-001", item: "Architecture narrative package is ready.", status: narrativeReady ? "ready" : "blocked" },
    { id: "EXTRACT-002", item: "Architecture narrative Markdown is available.", status: narrativeMd !== null && narrativeSections >= 6 ? "ready" : "blocked" },
    { id: "EXTRACT-003", item: "Architecture diagram is available.", status: diagram !== null && architectureLayers >= 7 ? "ready" : "blocked" },
    { id: "EXTRACT-004", item: "Methods text blocks are available.", status: methods !== null ? "ready" : "blocked" },
    { id: "EXTRACT-005", item: "Operational support appendix is available.", status: appendix !== null ? "ready" : "blocked" },
    { id: "EXTRACT-006", item: "Script inventory is available.", status: scriptInventory !== null ? "ready" : "blocked" },
    { id: "EXTRACT-007", item: "Support-only artifact review is available.", status: artifactReview !== null ? "ready" : "blocked" },
    { id: "EXTRACT-008", item: "Minimal research pipeline is available.", status: minimalPipeline !== null && minimalSteps >= 6 ? "ready" : "blocked" },
    { id: "EXTRACT-009", item: "Research Core script set is generated.", status: coreScriptSet.length >= 5 ? "ready" : "blocked" },
    { id: "EXTRACT-010", item: "Final dissertation wording requires manual review.", status: "needs-manual-work" }
  ];

  const blockedItems = extractionChecklist.filter((item) => item.status === "blocked");
  const readyForResearchCoreUse = narrativeReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-research-core-extraction-package-1.133.0",
    generatedAt: new Date().toISOString(),
    readyForResearchCoreUse,
    sourceArchitectureNarrativePackage: narrativePath,
    sourceFullSystemReadinessReport: fullReportPath,
    version,
    coreComponents,
    coreScriptSet,
    coreArtifactSet,
    operationalBoundary,
    dissertationArchitectureTable,
    extractionChecklist,
    recommendedNextStep: readyForResearchCoreUse
      ? "use the extracted research core as the primary paper and dissertation architecture and keep operational support in appendix scope"
      : "complete architecture narrative outputs before extracting the research core"
  };

  const decisionOut = {
    schemaVersion: "sodpub-research-core-extraction-package-decision-1.133.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForResearchCoreUse ? "research-core-extraction-package-ready" : "research-core-extraction-package-blocked",
    readyForResearchCoreUse,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: extractionChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    coreComponents: coreComponents.length,
    coreScripts: coreScriptSet.length,
    coreArtifacts: coreArtifactSet.length,
    operationalBoundaryItems: operationalBoundary.length,
    dissertationRows: dissertationArchitectureTable.length,
    extractionChecks: extractionChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const coreMd = [
    "# SODPUB Research Core Extraction",
    "",
    `Version: ${version}`,
    "",
    "## Research Core definition",
    "",
    "The Research Core is the smallest architecture that should be used to explain SODPUB as a scientific contribution. It consists of execution, evidence/readiness, and empirical evaluation capabilities.",
    "",
    "## Included components",
    "",
    ...coreComponents.filter((item) => item.include).map((item) => `- ${item.id}: ${item.component}. ${item.reason}`),
    "",
    "## Excluded from the minimal core",
    "",
    ...operationalBoundary.map((item) => `- ${item.id}: ${item.supportArea}. Treatment: ${item.treatment}. Reason: ${item.reason}`),
    "",
    "## Recommended dissertation use",
    "",
    ...dissertationArchitectureTable.map((item) => `- ${item.id}: ${item.chapterArea}. Include: ${item.include}. Evidence: ${item.evidenceSource}`),
    ""
  ].join("\n");

  const writeCsv = async (fileName: string, rows: unknown[][]) => {
    await writeFile(path.join(outputDir, fileName), rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "research-core-extraction-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-extraction-decision.json"), JSON.stringify(decisionOut, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-extraction.md"), coreMd, "utf-8");

  await writeCsv("research-core-script-set.csv", [
    ["id", "script", "group", "use", "required"],
    ...coreScriptSet.map((row) => [row.id, row.script, row.group, row.use, String(row.required)])
  ]);
  await writeCsv("research-core-artifact-set.csv", [
    ["id", "artifact", "role", "classification"],
    ...coreArtifactSet.map((row) => [row.id, row.artifact, row.role, row.classification])
  ]);
  await writeCsv("operational-support-boundary.csv", [
    ["id", "supportArea", "treatment", "reason"],
    ...operationalBoundary.map((row) => [row.id, row.supportArea, row.treatment, row.reason])
  ]);
  await writeCsv("dissertation-architecture-table.csv", [
    ["id", "chapterArea", "include", "evidenceSource"],
    ...dissertationArchitectureTable.map((row) => [row.id, row.chapterArea, row.include, row.evidenceSource])
  ]);
  await writeCsv("research-core-extraction-checklist.csv", [
    ["id", "item", "status"],
    ...extractionChecklist.map((row) => [row.id, row.item, row.status])
  ]);

  console.log(JSON.stringify(decisionOut, null, 2));
  if (!readyForResearchCoreUse) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
