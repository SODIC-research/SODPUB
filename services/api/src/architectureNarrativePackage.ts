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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "architecture-narrative-package"));

  const fullReportPath = path.join(dataDir, "full-system-readiness-report", "full-system-readiness-report.json");
  const decisionPath = path.join(dataDir, "full-system-readiness-report", "full-system-readiness-decision.json");
  const reportMdPath = path.join(dataDir, "full-system-readiness-report", "full-system-readiness-report.md");
  const layerMapPath = path.join(dataDir, "full-system-readiness-report", "architecture-layer-map.csv");
  const researchCorePath = path.join(dataDir, "full-system-readiness-report", "research-core-vs-operational-support.csv");
  const scriptInventoryPath = path.join(dataDir, "full-system-readiness-report", "script-inventory-grouped.csv");
  const minimalPipelinePath = path.join(dataDir, "full-system-readiness-report", "minimal-research-pipeline.md");

  const fullReport = await readJson<GenericObject>(fullReportPath);
  const decision = await readJson<GenericObject>(decisionPath);
  const reportMd = await readText(reportMdPath);
  const layerMap = await readText(layerMapPath);
  const researchCore = await readText(researchCorePath);
  const scriptInventory = await readText(scriptInventoryPath);
  const minimalPipeline = await readText(minimalPipelinePath);

  const fullReady = textAt(decision, "decision") === "full-system-readiness-report-ready" && boolAt(decision, "readyForArchitectureConsolidation");
  const architectureLayers = numberAt(decision, "architectureLayers") ?? 0;
  const scripts = numberAt(decision, "scripts") ?? 0;
  const scannedArtifacts = numberAt(decision, "scannedArtifacts") ?? 0;
  const redundancyCandidates = numberAt(decision, "redundancyCandidates") ?? 0;
  const minimalResearchPipelineSteps = numberAt(decision, "minimalResearchPipelineSteps") ?? 0;
  const version = textAt(fullReport, "version") || "unknown";

  const narrativeSections = [
    { id: "NARR-001", section: "System purpose", audience: "paper introduction and system overview", claim: "SODPUB is an executable publishing workflow architecture that produces auditable evidence artifacts for open data publishing." },
    { id: "NARR-002", section: "Research Core", audience: "methods section and dissertation architecture chapter", claim: "The scientific core consists of workflow execution, evidence generation, validation, readiness gates, empirical reporting, and claim control." },
    { id: "NARR-003", section: "Operational Support", audience: "appendix or implementation chapter", claim: "Submission, review, publication, impact, and stewardship layers support the publication lifecycle but are not required for the minimal empirical research pipeline." },
    { id: "NARR-004", section: "Evidence model", audience: "methodology and reproducibility section", claim: "Each layer writes machine-readable artifacts, readiness decisions, and contracts to make system state inspectable." },
    { id: "NARR-005", section: "Boundary of claims", audience: "limitations and validity section", claim: "Empirical, publication, and impact claims remain gated until supported by observed evidence from named sources." },
    { id: "NARR-006", section: "Minimal research pipeline", audience: "reviewer-facing reproducibility description", claim: "The minimal research pipeline separates scientific evaluation from operational lifecycle support." }
  ];

  const figureCaptions = [
    { id: "FIG-001", figure: "System layer diagram", caption: "Layered SODPUB architecture separating Research Core from Operational Support." },
    { id: "FIG-002", figure: "Minimal research pipeline", caption: "Minimal pipeline for reproducing the scientific core without lifecycle-support overhead." },
    { id: "FIG-003", figure: "Evidence and readiness flow", caption: "Evidence packages, contracts, and readiness decisions form the audit trail of each pipeline stage." }
  ];

  const reviewerExplanationBlocks = [
    { id: "REVEXP-001", concern: "The system appears too large.", response: "The architecture distinguishes a minimal Research Core from Operational Support layers. Only the Research Core is needed to understand the scientific contribution." },
    { id: "REVEXP-002", concern: "Lifecycle artifacts may look speculative.", response: "Operational lifecycle layers prepare structures and gates but do not claim real submission, publication, or impact events without manual evidence." },
    { id: "REVEXP-003", concern: "The empirical scope may be unclear.", response: "The minimal research pipeline limits the empirical core to evidence generation, validation, reporting, and claim control." },
    { id: "REVEXP-004", concern: "Reproducibility may be hard to follow.", response: "The consolidated report provides a six-step minimal research pipeline, grouped scripts, and explicit artifacts for validation." }
  ];

  const mermaidDiagram = `flowchart TD
  A[Execution Core] --> B[Evidence and Readiness Core]
  B --> C[Empirical Evaluation Core]
  C --> D[Manuscript and Submission Support]
  D --> E[Review and Camera-Ready Support]
  E --> F[Publication and Impact Support]
  F --> G[Long-Term Stewardship Support]

  subgraph Research_Core[Research Core]
    A
    B
    C
  end

  subgraph Operational_Support[Operational Support]
    D
    E
    F
    G
  end

  B --> H[Evidence Package]
  B --> I[Readiness Gates]
  C --> J[Empirical Report]
  C --> K[Claims Guard]
`;

  const architectureNarrativeMd = [
    "# SODPUB Architecture Narrative",
    "",
    `Version: ${version}`,
    "",
    "## One-sentence architecture summary",
    "",
    "SODPUB is a workflow-driven evidence architecture for auditable open data publishing that separates its scientific Research Core from operational lifecycle support.",
    "",
    "## Research Core",
    "",
    "The Research Core contains the components that should be foregrounded in a paper or dissertation: workflow execution, evidence generation, validation, readiness contracts, empirical reporting, and claim control. This is the part that explains the scientific contribution.",
    "",
    "## Operational Support",
    "",
    "Operational Support covers manuscript preparation, submission, review response, camera-ready preparation, publication release, post-publication monitoring, impact evidence, impact reporting, and long-term stewardship. These layers support the lifecycle of a research artifact but should not inflate the minimal scientific architecture.",
    "",
    "## Recommended wording",
    "",
    ...narrativeSections.map((row) => `### ${row.section}\n\nAudience: ${row.audience}\n\nClaim: ${row.claim}\n`),
    "",
    "## System size context",
    "",
    `The full-system readiness report scanned ${scripts} scripts and ${scannedArtifacts} artifacts. It identified ${architectureLayers} architecture layers and ${redundancyCandidates} redundancy candidates for manual review.`,
    ""
  ].join("\n");

  const methodsTextBlocksMd = [
    "# Methods Text Blocks",
    "",
    "## Architecture",
    "",
    "SODPUB is organized as a layered workflow architecture. The Research Core includes executable workflow logic, evidence package generation, readiness validation, empirical reporting, and claim control. Operational Support layers support submission, review, publication, impact, and stewardship activities but are not required for the minimal empirical evaluation.",
    "",
    "## Evidence and auditability",
    "",
    "Each pipeline layer produces explicit artifacts, including machine-readable package outputs, decision files, contracts, and readiness gates. This makes the execution state inspectable and allows downstream checks to distinguish completed, blocked, and manual-gate states.",
    "",
    "## Scope control",
    "",
    "To avoid over-claiming, empirical and impact-related layers separate generated structures from observed evidence. Submission, publication, citation, indexing, usage, and impact states remain manual gates until supported by named source evidence.",
    ""
  ].join("\n");

  const appendixMd = [
    "# Operational Support Appendix",
    "",
    "Operational Support contains lifecycle layers that are useful for managing a research artifact but should be described as support infrastructure rather than the core scientific contribution.",
    "",
    "## Included support areas",
    "",
    "- Manuscript and submission readiness",
    "- Review response and camera-ready preparation",
    "- Publication release and DOI synchronization",
    "- Post-publication monitoring",
    "- Impact evidence and impact report preparation",
    "- Long-term stewardship and maintenance decisions",
    "",
    "## Interpretation rule",
    "",
    "These layers are valid engineering support, but they must not be presented as completed real-world events unless manual observations or final source-backed values have been inserted.",
    ""
  ].join("\n");

  const narrativeChecklist = [
    { id: "ARCHNARR-001", item: "Full-system readiness report is ready.", status: fullReady ? "ready" : "blocked" },
    { id: "ARCHNARR-002", item: "Full-system Markdown report is available.", status: reportMd !== null ? "ready" : "blocked" },
    { id: "ARCHNARR-003", item: "Architecture layer map is available.", status: layerMap !== null && architectureLayers >= 7 ? "ready" : "blocked" },
    { id: "ARCHNARR-004", item: "Research Core vs Operational Support map is available.", status: researchCore !== null ? "ready" : "blocked" },
    { id: "ARCHNARR-005", item: "Grouped script inventory is available.", status: scriptInventory !== null && scripts >= 1 ? "ready" : "blocked" },
    { id: "ARCHNARR-006", item: "Minimal research pipeline is available.", status: minimalPipeline !== null && minimalResearchPipelineSteps >= 6 ? "ready" : "blocked" },
    { id: "ARCHNARR-007", item: "Architecture narrative is generated.", status: narrativeSections.length >= 6 ? "ready" : "blocked" },
    { id: "ARCHNARR-008", item: "Mermaid layer diagram is generated.", status: mermaidDiagram.length > 0 ? "ready" : "blocked" },
    { id: "ARCHNARR-009", item: "Final paper/dissertation wording must be reviewed manually.", status: "needs-manual-work" },
    { id: "ARCHNARR-010", item: "Final figure layout must be adjusted manually for venue format.", status: "needs-manual-work" }
  ];

  const blockedItems = narrativeChecklist.filter((item) => item.status === "blocked");
  const readyForArchitectureNarrativeUse = fullReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-architecture-narrative-package-1.132.0",
    generatedAt: new Date().toISOString(),
    readyForArchitectureNarrativeUse,
    sourceFullSystemReadinessReport: fullReportPath,
    sourceFullSystemDecision: decisionPath,
    version,
    architectureLayers,
    scripts,
    scannedArtifacts,
    redundancyCandidates,
    minimalResearchPipelineSteps,
    narrativeSections,
    figureCaptions,
    reviewerExplanationBlocks,
    narrativeChecklist,
    recommendedNextStep: readyForArchitectureNarrativeUse
      ? "use the narrative, Mermaid diagram, and methods text blocks in the paper or dissertation architecture section"
      : "complete full-system readiness consolidation before preparing architecture narrative outputs"
  };

  const decisionOut = {
    schemaVersion: "sodpub-architecture-narrative-package-decision-1.132.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForArchitectureNarrativeUse ? "architecture-narrative-package-ready" : "architecture-narrative-package-blocked",
    readyForArchitectureNarrativeUse,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: narrativeChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    narrativeSections: narrativeSections.length,
    figureCaptions: figureCaptions.length,
    reviewerExplanationBlocks: reviewerExplanationBlocks.length,
    narrativeChecks: narrativeChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const writeCsv = async (fileName: string, rows: unknown[][]) => {
    await writeFile(path.join(outputDir, fileName), rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "architecture-narrative-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "architecture-narrative-decision.json"), JSON.stringify(decisionOut, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "architecture-narrative.md"), architectureNarrativeMd, "utf-8");
  await writeFile(path.join(outputDir, "architecture-layer-diagram.mmd"), mermaidDiagram, "utf-8");
  await writeFile(path.join(outputDir, "methods-text-blocks.md"), methodsTextBlocksMd, "utf-8");
  await writeFile(path.join(outputDir, "operational-support-appendix.md"), appendixMd, "utf-8");

  await writeCsv("architecture-narrative-sections.csv", [
    ["id", "section", "audience", "claim"],
    ...narrativeSections.map((row) => [row.id, row.section, row.audience, row.claim])
  ]);
  await writeCsv("architecture-figure-captions.csv", [
    ["id", "figure", "caption"],
    ...figureCaptions.map((row) => [row.id, row.figure, row.caption])
  ]);
  await writeCsv("reviewer-explanation-blocks.csv", [
    ["id", "concern", "response"],
    ...reviewerExplanationBlocks.map((row) => [row.id, row.concern, row.response])
  ]);
  await writeCsv("architecture-narrative-checklist.csv", [
    ["id", "item", "status"],
    ...narrativeChecklist.map((row) => [row.id, row.item, row.status])
  ]);

  console.log(JSON.stringify(decisionOut, null, 2));
  if (!readyForArchitectureNarrativeUse) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
