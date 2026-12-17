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

const textAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return "";
  const value = (obj as Record<string, unknown>)[key];
  return typeof value === "string" ? value : "";
};

const arrayAt = (obj: unknown, key: string) => {
  if (typeof obj !== "object" || obj === null) return [];
  const value = (obj as Record<string, unknown>)[key];
  return Array.isArray(value) ? value : [];
};

const csvEscape = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;

const main = async () => {
  const dataDir = path.resolve(process.argv[2] ?? "data");
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-research-writing-package"));
  const consolidationPath = path.join(dataDir, "pilot-system-consolidation-package", "pilot-system-consolidation-package.json");
  const consolidationDecisionPath = path.join(dataDir, "pilot-system-consolidation-package", "pilot-system-consolidation-package-decision.json");

  const consolidationPackage = await readJson<GenericObject>(consolidationPath);
  const consolidationDecision = await readJson<GenericObject>(consolidationDecisionPath);

  const simplifiedArchitecture = typeof consolidationPackage?.simplifiedArchitecture === "object" && consolidationPackage.simplifiedArchitecture !== null ? consolidationPackage.simplifiedArchitecture as GenericObject : {};
  const corePipeline = arrayAt(simplifiedArchitecture, "corePipeline") as Array<GenericObject>;
  const decision = textAt(consolidationDecision, "decision");
  const fullSystemReady = typeof consolidationDecision?.fullSystemReady === "boolean" ? consolidationDecision.fullSystemReady : false;

  const researchCoreStages = corePipeline.filter((stage) => textAt(stage, "scope") === "research-core");
  const publicationBridgeStages = corePipeline.filter((stage) => textAt(stage, "scope") === "publication-bridge");
  const operationalSupportStages = corePipeline.filter((stage) => textAt(stage, "scope") === "operational-support");
  const crossCuttingStages = corePipeline.filter((stage) => textAt(stage, "scope") === "cross-cutting");

  const architectureNarrative = {
    schemaVersion: "sodpub-research-writing-architecture-narrative-1.113.0",
    oneSentenceContribution: "SODPUB is a workflow-driven evidence infrastructure for auditable open data publishing, separating the scientific core of process-based evidence generation from operational publication, preservation, and governance support layers.",
    shortContributionParagraph: "The core contribution of SODPUB is not another portal connector or metadata editor. Instead, SODPUB formalizes open data publishing as an executable workflow that produces structured evidence about decisions, quality gates, exceptions, and release states. The architecture separates research-core stages, such as pilot readiness, evaluation metrics, findings, baseline comparison, and manuscript evidence, from operational-support stages used for reproducible publication, release, DOI deposit, preservation, maintenance, stewardship, governance, and launch.",
    dissertationFraming: "For dissertation use, the architecture should be presented as a layered research prototype. The inner layer is the scientifically evaluated workflow-evidence pipeline. The outer layers demonstrate how the resulting evidence can be packaged for publication, long-term preservation, and governance, but they should not be overclaimed as empirically validated production infrastructure.",
    paperFraming: "For a paper, the recommended focus is the Research Core plus the Publication Bridge. Operational-support layers should be summarized as reproducibility infrastructure in one compact paragraph or table."
  };

  const paperSectionDrafts = [
    {
      id: "SEC-001",
      section: "System overview",
      draft: "SODPUB implements open data publishing as a workflow-driven evidence pipeline. Each execution produces structured artifacts that document process steps, quality checks, exceptions, decisions, and release states. This design makes the publishing process inspectable and comparable across runs, while avoiding a narrow dependency on one portal implementation."
    },
    {
      id: "SEC-002",
      section: "Architecture boundary",
      draft: "The architecture distinguishes between the Research Core and Operational Support. The Research Core contains the workflow execution, pilot readiness, evaluation, findings, baseline comparison, study dossier, and manuscript-facing evidence packages. Operational Support contains publication, release, DOI, preservation, maintenance, stewardship, governance, and launch layers. These support layers improve reproducibility and sustainability, but the central scientific claim remains the evidence-generating publishing workflow."
    },
    {
      id: "SEC-003",
      section: "Evaluation focus",
      draft: "The intended evaluation should focus on whether workflow-based standardization reduces skipped publishing steps, improves evidence completeness, and makes quality and exception decisions more transparent compared with ad hoc or portal-native publishing. Claims about organizational adoption, production reliability, or connector coverage require separate empirical validation."
    },
    {
      id: "SEC-004",
      section: "Limitations",
      draft: "The current prototype should be interpreted as a research infrastructure rather than a production-certified publishing platform. The artifact chain is extensive and supports reproducibility, but real-world claims require live portal connectors, real organizational publishing runs, and repeated comparisons against baseline workflows."
    }
  ];

  const contributionBoundary = [
    { id: "BOUND-001", layer: "Research Core", includeInMainClaim: true, recommendedTreatment: "central contribution", examples: researchCoreStages.map((stage) => textAt(stage, "stage")).join("; ") },
    { id: "BOUND-002", layer: "Publication Bridge", includeInMainClaim: true, recommendedTreatment: "supporting contribution", examples: publicationBridgeStages.map((stage) => textAt(stage, "stage")).join("; ") },
    { id: "BOUND-003", layer: "Operational Support", includeInMainClaim: false, recommendedTreatment: "reproducibility and sustainability support", examples: operationalSupportStages.map((stage) => textAt(stage, "stage")).join("; ") },
    { id: "BOUND-004", layer: "Cross-Cutting Consolidation", includeInMainClaim: false, recommendedTreatment: "documentation and explanation support", examples: crossCuttingStages.map((stage) => textAt(stage, "stage")).join("; ") }
  ];

  const supportLayerTable = [
    { layer: "Release and DOI", purpose: "make artifacts citable and externally reviewable", overclaimRisk: "medium", writingAdvice: "describe as reproducibility support" },
    { layer: "Preservation and maintenance", purpose: "define fixity, access, review, and escalation practices", overclaimRisk: "medium", writingAdvice: "describe as stewardship planning" },
    { layer: "Governance and launch", purpose: "assign roles, define runbooks, and prepare operational use", overclaimRisk: "high", writingAdvice: "avoid claiming production validation without real deployments" },
    { layer: "System consolidation", purpose: "reduce architectural complexity for communication", overclaimRisk: "low", writingAdvice: "use for paper and dissertation explanation" }
  ];

  const writingChecklist = [
    { id: "WRITE-001", item: "State the one-sentence contribution clearly.", status: "ready" },
    { id: "WRITE-002", item: "Separate Research Core from Operational Support.", status: researchCoreStages.length > 0 && operationalSupportStages.length > 0 ? "ready" : "blocked" },
    { id: "WRITE-003", item: "Avoid presenting operational support layers as empirically validated production infrastructure.", status: "ready" },
    { id: "WRITE-004", item: "Keep evaluation claims focused on evidence completeness, skipped steps, transparency, and comparability.", status: "ready" },
    { id: "WRITE-005", item: "Add real pilot results before making empirical effectiveness claims.", status: "needs-manual-work" },
    { id: "WRITE-006", item: "Add target-venue citations and related work manually.", status: "needs-manual-work" }
  ];

  const blockedItems = writingChecklist.filter((item) => item.status === "blocked");
  const readyForResearchWriting = fullSystemReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-research-writing-package-1.113.0",
    generatedAt: new Date().toISOString(),
    readyForResearchWriting,
    sourceSystemConsolidationPackage: consolidationPath,
    sourceSystemConsolidationDecision: consolidationDecisionPath,
    sourceSystemDecision: decision,
    architectureNarrative,
    paperSectionDrafts,
    contributionBoundary,
    supportLayerTable,
    writingChecklist,
    recommendedNextStep: readyForResearchWriting
      ? "use this package as the canonical writing source for the SODPUB system architecture section"
      : "generate or fix the system consolidation package before research writing"
  };

  const packageDecision = {
    schemaVersion: "sodpub-pilot-research-writing-package-decision-1.113.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForResearchWriting ? "pilot-research-writing-package-ready" : "pilot-research-writing-package-blocked",
    readyForResearchWriting,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: writingChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const architectureMd = [
    "# SODPUB Research Architecture Narrative",
    "",
    "## One-sentence contribution",
    "",
    architectureNarrative.oneSentenceContribution,
    "",
    "## Short contribution paragraph",
    "",
    architectureNarrative.shortContributionParagraph,
    "",
    "## Paper framing",
    "",
    architectureNarrative.paperFraming,
    "",
    "## Dissertation framing",
    "",
    architectureNarrative.dissertationFraming,
    "",
    "## Contribution boundary",
    "",
    ...contributionBoundary.map((item) => `- **${item.layer}**: ${item.recommendedTreatment}; include in main claim: ${item.includeInMainClaim}; examples: ${item.examples || "n/a"}`),
    "",
    "## Support-layer treatment",
    "",
    "| Layer | Purpose | Overclaim risk | Writing advice |",
    "|---|---|---|---|",
    ...supportLayerTable.map((item) => `| ${item.layer} | ${item.purpose} | ${item.overclaimRisk} | ${item.writingAdvice} |`),
    ""
  ].join("\n");

  const paperDraftMd = [
    "# SODPUB Paper Section Drafts",
    "",
    ...paperSectionDrafts.flatMap((section) => [`## ${section.section}`, "", section.draft, ""]),
    "## Writing checklist",
    "",
    ...writingChecklist.map((item) => `- ${item.id}: ${item.item} (${item.status})`),
    ""
  ].join("\n");

  const boundaryRows = [
    ["id", "layer", "includeInMainClaim", "recommendedTreatment", "examples"],
    ...contributionBoundary.map((item) => [item.id, item.layer, String(item.includeInMainClaim), item.recommendedTreatment, item.examples])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...writingChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-research-writing-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-research-writing-package-decision.json"), JSON.stringify(packageDecision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-research-architecture-narrative.md"), architectureMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-paper-section-drafts.md"), paperDraftMd, "utf-8");
  await writeFile(path.join(outputDir, "pilot-contribution-boundary.csv"), boundaryRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-writing-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(packageDecision, null, 2));
  if (!readyForResearchWriting) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
