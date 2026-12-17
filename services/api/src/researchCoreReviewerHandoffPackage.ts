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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "research-core-reviewer-handoff-package"));

  const distributionPath = path.join(dataDir, "research-core-distribution-package", "research-core-distribution-package.json");
  const distributionDecisionPath = path.join(dataDir, "research-core-distribution-package", "research-core-distribution-decision.json");
  const bundleReadmePath = path.join(dataDir, "research-core-distribution-package", "research-core-bundle-readme.md");
  const boundaryPath = path.join(dataDir, "research-core-distribution-package", "research-core-operational-support-boundary.md");
  const manifestPath = path.join(dataDir, "research-core-distribution-package", "research-core-distribution-manifest.csv");
  const architecturePath = path.join(dataDir, "research-core-distribution-package", "research-core-architecture-table.csv");
  const commandsPath = path.join(dataDir, "research-core-distribution-package", "research-core-reproducibility-commands.csv");
  const checklistPath = path.join(dataDir, "research-core-distribution-package", "research-core-distribution-checklist.csv");

  const distribution = await readJson<GenericObject>(distributionPath);
  const distributionDecision = await readJson<GenericObject>(distributionDecisionPath);
  const bundleReadme = await readText(bundleReadmePath);
  const boundary = await readText(boundaryPath);
  const manifest = await readText(manifestPath);
  const architecture = await readText(architecturePath);
  const commands = await readText(commandsPath);
  const checklist = await readText(checklistPath);

  const distributionReady = textAt(distributionDecision, "decision") === "research-core-distribution-package-ready" && boolAt(distributionDecision, "readyForResearchCoreDistribution");
  const distributionFiles = numberAt(distributionDecision, "distributionFiles") ?? 0;
  const architectureRows = numberAt(distributionDecision, "architectureRows") ?? 0;
  const reproducibilityCommands = numberAt(distributionDecision, "reproducibilityCommands") ?? 0;
  const distributionChecks = numberAt(distributionDecision, "distributionChecks") ?? 0;
  const version = textAt(distribution, "version") || "unknown";

  const reviewerFileIndex = [
    { id: "REVFILE-001", file: "reviewer-handoff-readme.md", role: "entry point for reviewers", priority: "required" },
    { id: "REVFILE-002", file: "reviewer-reproducibility-protocol.md", role: "step-by-step verification protocol", priority: "required" },
    { id: "REVFILE-003", file: "reviewer-scope-guard.md", role: "prevents confusing Operational Support with Research Core", priority: "required" },
    { id: "REVFILE-004", file: "reviewer-file-index.csv", role: "machine-readable handoff file overview", priority: "required" },
    { id: "REVFILE-005", file: "reviewer-command-checklist.csv", role: "command-level reviewer checklist", priority: "required" },
    { id: "REVFILE-006", file: "reviewer-evidence-map.csv", role: "maps reviewer questions to Research Core evidence", priority: "required" },
    { id: "REVFILE-007", file: "reviewer-handoff-checklist.csv", role: "handoff readiness checklist", priority: "required" }
  ];

  const commandChecklist = [
    { id: "REVCMD-001", command: "npm install", reviewerPurpose: "install the dependency tree", expectedEvidence: "installation completes and npm reports zero vulnerabilities in the checked environment" },
    { id: "REVCMD-002", command: "npm run build", reviewerPurpose: "verify the repository compiles", expectedEvidence: "core, api, worker, and frontend build steps complete" },
    { id: "REVCMD-003", command: "npm run doctor", reviewerPurpose: "verify basic environment and system readiness", expectedEvidence: "doctor output has passed=true" },
    { id: "REVCMD-004", command: "npm run research -- system:full-readiness-report", reviewerPurpose: "generate the architecture consolidation report", expectedEvidence: "full-system-readiness-report-ready" },
    { id: "REVCMD-005", command: "npm run research -- system:architecture-narrative-package", reviewerPurpose: "generate paper/dissertation architecture narrative", expectedEvidence: "architecture-narrative-package-ready" },
    { id: "REVCMD-006", command: "npm run research -- system:research-core-extraction-package", reviewerPurpose: "extract the scientific Research Core", expectedEvidence: "research-core-extraction-package-ready" },
    { id: "REVCMD-007", command: "npm run research -- system:research-core-distribution-package", reviewerPurpose: "generate compact Research Core distribution", expectedEvidence: "research-core-distribution-package-ready" },
    { id: "REVCMD-008", command: "npm run research -- system:research-core-reviewer-handoff-package", reviewerPurpose: "generate reviewer handoff package", expectedEvidence: "research-core-reviewer-handoff-package-ready" }
  ];

  const evidenceMap = [
    { id: "EVMAP-001", reviewerQuestion: "What is the scientific core?", evidenceFile: "research-core-bundle-readme.md", answerBoundary: "Execution, Evidence/Readiness, and Empirical Evaluation are core; lifecycle support is appendix-scope." },
    { id: "EVMAP-002", reviewerQuestion: "How can the architecture be reproduced?", evidenceFile: "research-core-reproducibility-commands.csv", answerBoundary: "Use the listed commands and check expected outcomes." },
    { id: "EVMAP-003", reviewerQuestion: "Which components are excluded from the main contribution?", evidenceFile: "research-core-operational-support-boundary.md", answerBoundary: "Submission, review, publication, impact, and stewardship are Operational Support." },
    { id: "EVMAP-004", reviewerQuestion: "How is the architecture summarized?", evidenceFile: "research-core-architecture-table.csv", answerBoundary: "Four-row table marks Operational Lifecycle Support as not included in main text." },
    { id: "EVMAP-005", reviewerQuestion: "Is the package ready for review?", evidenceFile: "research-core-distribution-decision.json", answerBoundary: "Decision must be research-core-distribution-package-ready." },
    { id: "EVMAP-006", reviewerQuestion: "Where should claims be limited?", evidenceFile: "reviewer-scope-guard.md", answerBoundary: "No unsupported publication, impact, usage, or citation claims." }
  ];

  const handoffChecklist = [
    { id: "REVHAND-001", item: "Research Core distribution package is ready.", status: distributionReady ? "ready" : "blocked" },
    { id: "REVHAND-002", item: "Research Core bundle README is available.", status: bundleReadme !== null ? "ready" : "blocked" },
    { id: "REVHAND-003", item: "Operational Support boundary is available.", status: boundary !== null ? "ready" : "blocked" },
    { id: "REVHAND-004", item: "Distribution manifest is available.", status: manifest !== null && distributionFiles >= 6 ? "ready" : "blocked" },
    { id: "REVHAND-005", item: "Architecture table is available.", status: architecture !== null && architectureRows >= 4 ? "ready" : "blocked" },
    { id: "REVHAND-006", item: "Reproducibility command list is available.", status: commands !== null && reproducibilityCommands >= 7 ? "ready" : "blocked" },
    { id: "REVHAND-007", item: "Distribution checklist is available.", status: checklist !== null && distributionChecks >= 10 ? "ready" : "blocked" },
    { id: "REVHAND-008", item: "Reviewer file index is generated.", status: reviewerFileIndex.length >= 7 ? "ready" : "blocked" },
    { id: "REVHAND-009", item: "Reviewer evidence map is generated.", status: evidenceMap.length >= 6 ? "ready" : "blocked" },
    { id: "REVHAND-010", item: "Final reviewer wording should be checked manually before submission.", status: "needs-manual-work" }
  ];

  const blockedItems = handoffChecklist.filter((item) => item.status === "blocked");
  const readyForReviewerHandoff = distributionReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-research-core-reviewer-handoff-package-1.135.0",
    generatedAt: new Date().toISOString(),
    readyForReviewerHandoff,
    sourceResearchCoreDistributionPackage: distributionPath,
    sourceResearchCoreDistributionDecision: distributionDecisionPath,
    version,
    reviewerFileIndex,
    commandChecklist,
    evidenceMap,
    handoffChecklist,
    recommendedNextStep: readyForReviewerHandoff
      ? "share the reviewer handoff README, reproducibility protocol, scope guard, command checklist, and evidence map with reviewers or dissertation supervisors"
      : "complete the Research Core distribution package before preparing reviewer handoff materials"
  };

  const decisionOut = {
    schemaVersion: "sodpub-research-core-reviewer-handoff-package-decision-1.135.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForReviewerHandoff ? "research-core-reviewer-handoff-package-ready" : "research-core-reviewer-handoff-package-blocked",
    readyForReviewerHandoff,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: handoffChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    reviewerFiles: reviewerFileIndex.length,
    commandChecks: commandChecklist.length,
    evidenceMappings: evidenceMap.length,
    handoffChecks: handoffChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const handoffReadme = [
    "# SODPUB Research Core Reviewer Handoff",
    "",
    `Version: ${version}`,
    "",
    "## Purpose",
    "",
    "This package gives reviewers or dissertation supervisors a compact path through the SODPUB Research Core. It avoids requiring them to inspect the complete lifecycle-support architecture.",
    "",
    "## What to review first",
    "",
    "1. `reviewer-scope-guard.md` to understand the boundary between Research Core and Operational Support.",
    "2. `reviewer-reproducibility-protocol.md` to run the reproducibility checks.",
    "3. `reviewer-evidence-map.csv` to map review questions to evidence files.",
    "4. `reviewer-command-checklist.csv` to verify command-level expected outcomes.",
    "",
    "## Core interpretation",
    "",
    "The Research Core contains the Execution Core, Evidence and Readiness Core, and Empirical Evaluation Core. Operational lifecycle packages are support infrastructure and should not be treated as the main scientific contribution.",
    ""
  ].join("\n");

  const protocol = [
    "# Reviewer Reproducibility Protocol",
    "",
    "Run the commands in order. Record command output and compare the observed result with the expected evidence.",
    "",
    ...commandChecklist.map((row) => `## ${row.id}\n\nCommand: \`${row.command}\`\n\nReviewer purpose: ${row.reviewerPurpose}\n\nExpected evidence: ${row.expectedEvidence}\n`),
    "## Interpretation rule",
    "",
    "Passing these commands verifies the compact Research Core handoff. It does not imply that real-world publication, citation, indexing, or impact events have occurred.",
    ""
  ].join("\n");

  const scopeGuard = [
    "# Reviewer Scope Guard",
    "",
    "## Research Core",
    "",
    "The Research Core is the part of SODPUB that should be reviewed as the scientific system contribution: executable workflow logic, evidence package generation, readiness validation, empirical reporting, and claim control.",
    "",
    "## Operational Support",
    "",
    "Submission, review-response, camera-ready, publication-release, post-publication monitoring, impact reporting, and long-term stewardship packages are support infrastructure. They may demonstrate lifecycle completeness, but they are not required to understand the core research mechanism.",
    "",
    "## Prohibited interpretation",
    "",
    "Do not interpret generated support artifacts as evidence that real submission, acceptance, publication, citation, indexing, usage, or impact events have occurred. Such claims require manually observed, source-backed evidence.",
    ""
  ].join("\n");

  const writeCsv = async (fileName: string, rows: unknown[][]) => {
    await writeFile(path.join(outputDir, fileName), rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "research-core-reviewer-handoff-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-reviewer-handoff-decision.json"), JSON.stringify(decisionOut, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "reviewer-handoff-readme.md"), handoffReadme, "utf-8");
  await writeFile(path.join(outputDir, "reviewer-reproducibility-protocol.md"), protocol, "utf-8");
  await writeFile(path.join(outputDir, "reviewer-scope-guard.md"), scopeGuard, "utf-8");

  await writeCsv("reviewer-file-index.csv", [
    ["id", "file", "role", "priority"],
    ...reviewerFileIndex.map((row) => [row.id, row.file, row.role, row.priority])
  ]);
  await writeCsv("reviewer-command-checklist.csv", [
    ["id", "command", "reviewerPurpose", "expectedEvidence"],
    ...commandChecklist.map((row) => [row.id, row.command, row.reviewerPurpose, row.expectedEvidence])
  ]);
  await writeCsv("reviewer-evidence-map.csv", [
    ["id", "reviewerQuestion", "evidenceFile", "answerBoundary"],
    ...evidenceMap.map((row) => [row.id, row.reviewerQuestion, row.evidenceFile, row.answerBoundary])
  ]);
  await writeCsv("reviewer-handoff-checklist.csv", [
    ["id", "item", "status"],
    ...handoffChecklist.map((row) => [row.id, row.item, row.status])
  ]);

  console.log(JSON.stringify(decisionOut, null, 2));
  if (!readyForReviewerHandoff) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
