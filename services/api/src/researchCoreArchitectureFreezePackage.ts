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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "research-core-architecture-freeze-package"));

  const finalReviewDir = path.join(dataDir, "research-core-final-review-package");
  const finalReviewPath = path.join(finalReviewDir, "research-core-final-review-package.json");
  const finalReviewDecisionPath = path.join(finalReviewDir, "research-core-final-review-decision.json");
  const finalReviewReportPath = path.join(finalReviewDir, "research-core-final-review-report.md");
  const releaseReadinessPath = path.join(finalReviewDir, "research-core-release-readiness-summary.md");
  const finalReviewItemsPath = path.join(finalReviewDir, "research-core-final-review-items.csv");
  const gapResolutionPath = path.join(finalReviewDir, "research-core-gap-resolution-plan.csv");
  const signoffPath = path.join(finalReviewDir, "research-core-final-signoff-checklist.csv");

  const fullSystemDir = path.join(dataDir, "full-system-readiness-report");
  const fullSystemReportPath = path.join(fullSystemDir, "full-system-readiness-report.json");
  const layerMapPath = path.join(fullSystemDir, "architecture-layer-map.csv");
  const scriptInventoryPath = path.join(fullSystemDir, "script-inventory-grouped.csv");
  const redundancyPath = path.join(fullSystemDir, "artifact-redundancy-candidates.csv");
  const supportOnlyPath = path.join(fullSystemDir, "dead-or-support-only-artifacts.csv");
  const minimalPipelinePath = path.join(fullSystemDir, "minimal-research-pipeline.md");

  const finalReview = await readJson<GenericObject>(finalReviewPath);
  const finalReviewDecision = await readJson<GenericObject>(finalReviewDecisionPath);
  const fullSystemReport = await readJson<GenericObject>(fullSystemReportPath);
  const finalReviewReport = await readText(finalReviewReportPath);
  const releaseReadiness = await readText(releaseReadinessPath);
  const finalReviewItems = await readText(finalReviewItemsPath);
  const gapResolution = await readText(gapResolutionPath);
  const signoff = await readText(signoffPath);
  const layerMap = await readText(layerMapPath);
  const scriptInventory = await readText(scriptInventoryPath);
  const redundancy = await readText(redundancyPath);
  const supportOnly = await readText(supportOnlyPath);
  const minimalPipeline = await readText(minimalPipelinePath);

  const finalReviewReady = textAt(finalReviewDecision, "decision") === "research-core-final-review-package-ready" && boolAt(finalReviewDecision, "readyForFinalReview");
  const finalReviewCount = numberAt(finalReviewDecision, "finalReviewItems") ?? 0;
  const gapResolutionCount = numberAt(finalReviewDecision, "gapResolutionItems") ?? 0;
  const signOffChecks = numberAt(finalReviewDecision, "signOffChecks") ?? 0;
  const scripts = typeof fullSystemReport?.summary === "object" && fullSystemReport.summary !== null
    ? numberAt(fullSystemReport.summary, "scripts") ?? 0
    : 0;
  const scannedArtifacts = typeof fullSystemReport?.summary === "object" && fullSystemReport.summary !== null
    ? numberAt(fullSystemReport.summary, "scannedArtifacts") ?? 0
    : 0;
  const redundancyCandidates = typeof fullSystemReport?.summary === "object" && fullSystemReport.summary !== null
    ? numberAt(fullSystemReport.summary, "redundancyCandidates") ?? 0
    : 0;
  const supportOrReviewNeeded = typeof fullSystemReport?.summary === "object" && fullSystemReport.summary !== null
    ? numberAt(fullSystemReport.summary, "supportOnlyOrReviewNeededArtifacts") ?? 0
    : 0;
  const version = textAt(finalReview, "version") || textAt(fullSystemReport, "version") || "unknown";

  const freezeDecisionItems = [
    { id: "FREEZE-001", decision: "Research Core is frozen as the scientific main system.", status: "accepted", rationale: "Execution Core, Evidence and Readiness Core, and Empirical Evaluation Core are sufficient for the paper and dissertation architecture." },
    { id: "FREEZE-002", decision: "Operational Support is appendix-scope by default.", status: "accepted", rationale: "Submission, review, publication, impact, stewardship, handoff, capsule, traceability, audit, and final review layers support lifecycle management but should not inflate the core contribution." },
    { id: "FREEZE-003", decision: "No new meta-layer should be added before real pilot data are available.", status: "accepted", rationale: "Additional generated layers would increase architecture overhead without improving empirical evidence." },
    { id: "FREEZE-004", decision: "The reviewer start point is the release readiness summary.", status: "accepted", rationale: "A single entry point reduces reviewer burden." },
    { id: "FREEZE-005", decision: "Redundancy candidates require manual review before deletion.", status: "accepted", rationale: "Automated classification is advisory and must not remove potentially useful research artifacts." },
    { id: "FREEZE-006", decision: "External metadata remain manual gates.", status: "accepted", rationale: "Repository URL, release tag, DOI, citation metadata, and impact observations must be source-backed." }
  ];

  const frozenCorePipeline = [
    { id: "PIPE-001", step: "Install and build", command: "npm install && npm run build", includeInMainText: true },
    { id: "PIPE-002", step: "Run doctor", command: "npm run doctor", includeInMainText: true },
    { id: "PIPE-003", step: "Generate full-system readiness report", command: "npm run research -- system:full-readiness-report", includeInMainText: false },
    { id: "PIPE-004", step: "Generate architecture narrative", command: "npm run research -- system:architecture-narrative-package", includeInMainText: false },
    { id: "PIPE-005", step: "Extract Research Core", command: "npm run research -- system:research-core-extraction-package", includeInMainText: true },
    { id: "PIPE-006", step: "Generate final review package", command: "npm run research -- system:research-core-final-review-ready", includeInMainText: false },
    { id: "PIPE-007", step: "Run real pilot evaluation", command: "manual empirical study step", includeInMainText: true }
  ];

  const cleanupPlan = [
    { id: "CLEAN-001", area: "Research Core artifacts", action: "keep", rationale: "required for scientific explanation and reproducibility" },
    { id: "CLEAN-002", area: "Operational Support lifecycle packages", action: "keep-as-appendix", rationale: "useful for repository and dissertation appendix but not main paper architecture" },
    { id: "CLEAN-003", area: "Reviewer handoff, release capsule, traceability, audit, and final review packages", action: "keep-as-release-support", rationale: "supports artifact review and release readiness" },
    { id: "CLEAN-004", area: "Redundancy candidates from full-system report", action: "manual-review", rationale: "automated candidates must be inspected before merging or archiving" },
    { id: "CLEAN-005", area: "Support-only or review-needed artifacts", action: "label-support-only", rationale: "avoid presenting support artifacts as scientific core" },
    { id: "CLEAN-006", area: "Future feature layers", action: "freeze", rationale: "do not add more architecture layers before real pilot data exist" }
  ];

  const paperScopeGuard = [
    { id: "SCOPE-001", rule: "Do not explain all generated layers in the paper main text.", reason: "the main paper should remain focused on Research Core and empirical evaluation" },
    { id: "SCOPE-002", rule: "Use Operational Support only as appendix or implementation-support context.", reason: "otherwise the system appears over-engineered and harder to review" },
    { id: "SCOPE-003", rule: "Do not report DOI, citation, indexing, usage, or impact values until observed.", reason: "generated readiness packages are not external evidence" },
    { id: "SCOPE-004", rule: "Use the final review report as release preparation, not as evaluation evidence.", reason: "real evaluation requires pilot runs and observed data" },
    { id: "SCOPE-005", rule: "Use the Research Core extraction as the canonical architecture explanation.", reason: "it is the stable scientific boundary" }
  ];

  const empiricalNextSteps = [
    { id: "EMP-001", step: "Select pilot datasets and organizations", requiredEvidence: "dataset IDs, organization names, publication context, and baseline state" },
    { id: "EMP-002", step: "Run baseline ad hoc or portal-native publishing", requiredEvidence: "manual process notes, skipped steps, validation outputs, and time/cost observations where available" },
    { id: "EMP-003", step: "Run SODPUB publishing workflow", requiredEvidence: "evidence package, validation report, readiness decisions, workflow logs, and metadata snapshot" },
    { id: "EMP-004", step: "Compare baseline and SODPUB runs", requiredEvidence: "compliance differences, skipped-step differences, evidence completeness, and reviewer-observable traceability" },
    { id: "EMP-005", step: "Prepare empirical claims", requiredEvidence: "only source-backed observed differences and explicitly bounded descriptive statistics" },
    { id: "EMP-006", step: "Update final review and audit packages", requiredEvidence: "real pilot artifacts and empirical report references" }
  ];

  const freezeChecklist = [
    { id: "AFREEZE-001", item: "Research Core final review package is ready.", status: finalReviewReady ? "ready" : "blocked" },
    { id: "AFREEZE-002", item: "Final review report is available.", status: finalReviewReport !== null ? "ready" : "blocked" },
    { id: "AFREEZE-003", item: "Release readiness summary is available.", status: releaseReadiness !== null ? "ready" : "blocked" },
    { id: "AFREEZE-004", item: "Final review items are available.", status: finalReviewItems !== null && finalReviewCount >= 7 ? "ready" : "blocked" },
    { id: "AFREEZE-005", item: "Gap resolution plan is available.", status: gapResolution !== null && gapResolutionCount >= 5 ? "ready" : "blocked" },
    { id: "AFREEZE-006", item: "Sign-off checklist is available.", status: signoff !== null && signOffChecks >= 10 ? "ready" : "blocked" },
    { id: "AFREEZE-007", item: "Full-system layer map is available.", status: layerMap !== null ? "ready" : "blocked" },
    { id: "AFREEZE-008", item: "Grouped script inventory is available.", status: scriptInventory !== null && scripts >= 1 ? "ready" : "blocked" },
    { id: "AFREEZE-009", item: "Redundancy candidate list is available.", status: redundancy !== null && redundancyCandidates >= 1 ? "ready" : "blocked" },
    { id: "AFREEZE-010", item: "Support-only artifact list is available.", status: supportOnly !== null && supportOrReviewNeeded >= 1 ? "ready" : "blocked" },
    { id: "AFREEZE-011", item: "Minimal research pipeline is available.", status: minimalPipeline !== null ? "ready" : "blocked" },
    { id: "AFREEZE-012", item: "Human architecture freeze sign-off is still required.", status: "needs-manual-work" }
  ];

  const blockedItems = freezeChecklist.filter((item) => item.status === "blocked");
  const readyForArchitectureFreeze = finalReviewReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-research-core-architecture-freeze-package-1.140.0",
    generatedAt: new Date().toISOString(),
    readyForArchitectureFreeze,
    sourceResearchCoreFinalReviewPackage: finalReviewPath,
    sourceResearchCoreFinalReviewDecision: finalReviewDecisionPath,
    sourceFullSystemReadinessReport: fullSystemReportPath,
    version,
    observedSystemSize: {
      scripts,
      scannedArtifacts,
      redundancyCandidates,
      supportOrReviewNeeded
    },
    freezeDecisionItems,
    frozenCorePipeline,
    cleanupPlan,
    paperScopeGuard,
    empiricalNextSteps,
    freezeChecklist,
    recommendedNextStep: readyForArchitectureFreeze
      ? "freeze architecture layers, perform manual cleanup review, and start real pilot runs with observed data"
      : "complete final review and full-system readiness artifacts before freezing the architecture"
  };

  const decisionOut = {
    schemaVersion: "sodpub-research-core-architecture-freeze-package-decision-1.140.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForArchitectureFreeze ? "research-core-architecture-freeze-package-ready" : "research-core-architecture-freeze-package-blocked",
    readyForArchitectureFreeze,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: freezeChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    freezeDecisions: freezeDecisionItems.length,
    frozenPipelineSteps: frozenCorePipeline.length,
    cleanupItems: cleanupPlan.length,
    paperScopeRules: paperScopeGuard.length,
    empiricalNextSteps: empiricalNextSteps.length,
    freezeChecks: freezeChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const freezeMd = [
    "# SODPUB Research Core Architecture Freeze",
    "",
    `Version: ${version}`,
    "",
    "## Freeze decision",
    "",
    `${decisionOut.decision}`,
    "",
    "## Frozen Research Core",
    "",
    "The scientific core is frozen as: Execution Core, Evidence and Readiness Core, and Empirical Evaluation Core. These are the components to explain in the main paper or dissertation architecture section.",
    "",
    "## Operational Support boundary",
    "",
    "All lifecycle, reviewer-handoff, release-capsule, traceability, audit, and final-review layers are support infrastructure. They may be used in appendices, supplementary material, or repository documentation, but they should not be presented as the main scientific contribution.",
    "",
    "## Freeze decisions",
    "",
    ...freezeDecisionItems.map((row) => `- ${row.id}: ${row.decision} Status: ${row.status}. Rationale: ${row.rationale}`),
    "",
    "## Cleanup plan",
    "",
    ...cleanupPlan.map((row) => `- ${row.id}: ${row.area}. Action: ${row.action}. Rationale: ${row.rationale}`),
    "",
    "## Next empirical steps",
    "",
    ...empiricalNextSteps.map((row) => `- ${row.id}: ${row.step}. Required evidence: ${row.requiredEvidence}`),
    "",
    "## Stop rule",
    "",
    "Do not add more architecture meta-layers before real pilot runs, real datasets, and real evaluation evidence are available.",
    ""
  ].join("\n");

  const reviewerStart = [
    "# SODPUB Reviewer Start Here",
    "",
    `Version: ${version}`,
    "",
    "## Read this first",
    "",
    "This repository contains a broad set of architecture, readiness, release, and audit support artifacts. Review the Research Core first.",
    "",
    "## Minimal path",
    "",
    "1. Read `data/research-core-architecture-freeze-package/research-core-architecture-freeze.md`.",
    "2. Read `data/research-core-final-review-package/research-core-release-readiness-summary.md`.",
    "3. Inspect `data/research-core-extraction-package/research-core-extraction.md`.",
    "4. Run `npm run build` and `npm run doctor`.",
    "5. Run `npm run research -- system:research-core-final-review-ready` if the generated review chain should be recreated.",
    "",
    "## Scope warning",
    "",
    "Do not interpret the Operational Support layers as the main scientific contribution. Do not interpret generated release or impact support files as evidence of real-world publication, citation, indexing, usage, or impact events.",
    ""
  ].join("\n");

  const releaseReadinessFreeze = [
    "# SODPUB Release Readiness Freeze Summary",
    "",
    `Version: ${version}`,
    "",
    "## Current readiness",
    "",
    readyForArchitectureFreeze ? "Architecture freeze package is ready for manual sign-off." : "Architecture freeze package is blocked.",
    "",
    "## Ready for pilot preparation",
    "",
    "- Research Core boundary is frozen.",
    "- Operational Support is appendix-scope.",
    "- Redundancy candidates are identified for manual review.",
    "- Paper scope guard is explicit.",
    "- Empirical next steps are documented.",
    "",
    "## Not yet done",
    "",
    "- Real pilot runs.",
    "- Real baseline comparisons.",
    "- Real empirical data analysis.",
    "- Final repository release tag.",
    "- Resolving DOI.",
    "- Final citation metadata.",
    "",
    "## Recommended next action",
    "",
    "Start pilot planning and real data collection. Do not extend the architecture with further meta-layers before empirical evidence exists.",
    ""
  ].join("\n");

  const writeCsv = async (fileName: string, rows: unknown[][]) => {
    await writeFile(path.join(outputDir, fileName), rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "research-core-architecture-freeze-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-architecture-freeze-decision.json"), JSON.stringify(decisionOut, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-architecture-freeze.md"), freezeMd, "utf-8");
  await writeFile(path.join(outputDir, "REVIEWER_START_HERE.md"), reviewerStart, "utf-8");
  await writeFile(path.join(outputDir, "research-core-release-readiness-freeze-summary.md"), releaseReadinessFreeze, "utf-8");

  await writeCsv("research-core-freeze-decisions.csv", [
    ["id", "decision", "status", "rationale"],
    ...freezeDecisionItems.map((row) => [row.id, row.decision, row.status, row.rationale])
  ]);
  await writeCsv("research-core-frozen-pipeline.csv", [
    ["id", "step", "command", "includeInMainText"],
    ...frozenCorePipeline.map((row) => [row.id, row.step, row.command, String(row.includeInMainText)])
  ]);
  await writeCsv("research-core-cleanup-plan.csv", [
    ["id", "area", "action", "rationale"],
    ...cleanupPlan.map((row) => [row.id, row.area, row.action, row.rationale])
  ]);
  await writeCsv("research-core-paper-scope-guard.csv", [
    ["id", "rule", "reason"],
    ...paperScopeGuard.map((row) => [row.id, row.rule, row.reason])
  ]);
  await writeCsv("research-core-empirical-next-steps.csv", [
    ["id", "step", "requiredEvidence"],
    ...empiricalNextSteps.map((row) => [row.id, row.step, row.requiredEvidence])
  ]);
  await writeCsv("research-core-architecture-freeze-checklist.csv", [
    ["id", "item", "status"],
    ...freezeChecklist.map((row) => [row.id, row.item, row.status])
  ]);

  console.log(JSON.stringify(decisionOut, null, 2));
  if (!readyForArchitectureFreeze) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
