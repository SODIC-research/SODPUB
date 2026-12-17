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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "research-core-traceability-matrix-package"));

  const capsuleDir = path.join(dataDir, "research-core-release-capsule-package");
  const capsulePath = path.join(capsuleDir, "research-core-release-capsule-package.json");
  const capsuleDecisionPath = path.join(capsuleDir, "research-core-release-capsule-decision.json");
  const capsuleReadmePath = path.join(capsuleDir, "research-core-release-capsule-readme.md");
  const reviewerIndexPath = path.join(capsuleDir, "research-core-release-capsule-reviewer-index.md");
  const citationNotePath = path.join(capsuleDir, "research-core-release-capsule-citation-note.md");
  const manifestPath = path.join(capsuleDir, "research-core-release-capsule-manifest.csv");
  const integrityPath = path.join(capsuleDir, "research-core-release-capsule-integrity-list.csv");
  const sharingChecklistPath = path.join(capsuleDir, "research-core-release-capsule-sharing-checklist.csv");

  const capsule = await readJson<GenericObject>(capsulePath);
  const capsuleDecision = await readJson<GenericObject>(capsuleDecisionPath);
  const capsuleReadme = await readText(capsuleReadmePath);
  const reviewerIndex = await readText(reviewerIndexPath);
  const citationNote = await readText(citationNotePath);
  const manifest = await readText(manifestPath);
  const integrity = await readText(integrityPath);
  const sharingChecklist = await readText(sharingChecklistPath);

  const capsuleReady = textAt(capsuleDecision, "decision") === "research-core-release-capsule-package-ready" && boolAt(capsuleDecision, "readyForReleaseCapsule");
  const releaseFiles = numberAt(capsuleDecision, "releaseFiles") ?? 0;
  const integrityRows = numberAt(capsuleDecision, "integrityRows") ?? 0;
  const missingSourceFiles = numberAt(capsuleDecision, "missingSourceFiles") ?? 0;
  const sharingChecks = numberAt(capsuleDecision, "sharingChecks") ?? 0;
  const version = textAt(capsule, "version") || "unknown";

  const claimTraceabilityMatrix = [
    { id: "CLAIM-001", claim: "SODPUB has a clearly scoped Research Core.", evidenceFile: "research-core-release-capsule-readme.md", validationSignal: "Research Core is defined as scientific contribution", limitation: "does not include Operational Support as core" },
    { id: "CLAIM-002", claim: "Operational Support is separated from scientific core material.", evidenceFile: "research-core-release-capsule-reviewer-index.md", validationSignal: "Reviewer reading path points to scope guard", limitation: "support layers remain appendix-scope unless explicitly used as evidence" },
    { id: "CLAIM-003", claim: "Reviewer handoff files are present and integrity-listed.", evidenceFile: "research-core-release-capsule-integrity-list.csv", validationSignal: "all source files present with SHA-256 values", limitation: "hashes reflect generated files at capsule creation time" },
    { id: "CLAIM-004", claim: "Citation and DOI metadata are not fabricated.", evidenceFile: "research-core-release-capsule-citation-note.md", validationSignal: "manual fields remain pending until observed", limitation: "final repository URL, DOI, release tag, and citation must be inserted manually" },
    { id: "CLAIM-005", claim: "The capsule is shareable as Research Core support material.", evidenceFile: "research-core-release-capsule-sharing-checklist.csv", validationSignal: "sharing readiness checklist has no blocked items", limitation: "final external sharing still requires manual wording review" },
    { id: "CLAIM-006", claim: "The release capsule has a machine-readable manifest.", evidenceFile: "research-core-release-capsule-manifest.csv", validationSignal: "release capsule files are listed with purpose and required flag", limitation: "manifest describes generated capsule files, not external repository state" }
  ];

  const commandEvidenceTraceability = [
    { id: "CMDEV-001", command: "npm run build", evidenceProduced: "compiled dist artifacts", expectedDecision: "build completes successfully", reviewerUse: "technical reproducibility" },
    { id: "CMDEV-002", command: "npm run doctor", evidenceProduced: "doctor result with passed=true", expectedDecision: "environment and core checks pass", reviewerUse: "environment readiness" },
    { id: "CMDEV-003", command: "npm run research -- system:full-readiness-report", evidenceProduced: "full-system-readiness-report-ready", expectedDecision: "architecture consolidation ready", reviewerUse: "architecture overview" },
    { id: "CMDEV-004", command: "npm run research -- system:architecture-narrative-package", evidenceProduced: "architecture-narrative-package-ready", expectedDecision: "architecture narrative ready", reviewerUse: "paper and dissertation wording" },
    { id: "CMDEV-005", command: "npm run research -- system:research-core-extraction-package", evidenceProduced: "research-core-extraction-package-ready", expectedDecision: "Research Core extracted", reviewerUse: "scientific scope" },
    { id: "CMDEV-006", command: "npm run research -- system:research-core-distribution-package", evidenceProduced: "research-core-distribution-package-ready", expectedDecision: "compact Research Core bundle ready", reviewerUse: "reviewer bundle" },
    { id: "CMDEV-007", command: "npm run research -- system:research-core-reviewer-handoff-package", evidenceProduced: "research-core-reviewer-handoff-package-ready", expectedDecision: "reviewer handoff ready", reviewerUse: "handoff verification" },
    { id: "CMDEV-008", command: "npm run research -- system:research-core-release-capsule-package", evidenceProduced: "research-core-release-capsule-package-ready", expectedDecision: "release capsule ready", reviewerUse: "shareable capsule" }
  ];

  const provenanceChain = [
    { id: "PROV-001", stage: "Full-system readiness report", input: "repository package scripts and critical files", output: "architecture layer map and minimal research pipeline" },
    { id: "PROV-002", stage: "Architecture narrative package", input: "full-system readiness report", output: "architecture narrative, Mermaid diagram, methods text, reviewer explanation blocks" },
    { id: "PROV-003", stage: "Research Core extraction package", input: "architecture narrative package", output: "Research Core components, scripts, artifacts, and Operational Support boundary" },
    { id: "PROV-004", stage: "Research Core distribution package", input: "Research Core extraction package", output: "compact Research Core bundle and reproducibility commands" },
    { id: "PROV-005", stage: "Reviewer handoff package", input: "Research Core distribution package", output: "reviewer protocol, scope guard, command checklist, and evidence map" },
    { id: "PROV-006", stage: "Release capsule package", input: "reviewer handoff package", output: "release capsule README, manifest, integrity list, citation note, and sharing checklist" },
    { id: "PROV-007", stage: "Traceability matrix package", input: "release capsule package", output: "claim traceability, command evidence traceability, provenance chain, and audit summary" }
  ];

  const traceabilityChecklist = [
    { id: "TRACE-001", item: "Research Core release capsule package is ready.", status: capsuleReady ? "ready" : "blocked" },
    { id: "TRACE-002", item: "Release capsule README is available.", status: capsuleReadme !== null ? "ready" : "blocked" },
    { id: "TRACE-003", item: "Release capsule reviewer index is available.", status: reviewerIndex !== null ? "ready" : "blocked" },
    { id: "TRACE-004", item: "Release capsule citation note is available.", status: citationNote !== null ? "ready" : "blocked" },
    { id: "TRACE-005", item: "Release capsule manifest is available.", status: manifest !== null && releaseFiles >= 7 ? "ready" : "blocked" },
    { id: "TRACE-006", item: "Integrity list is available and complete.", status: integrity !== null && integrityRows >= 9 && missingSourceFiles === 0 ? "ready" : "blocked" },
    { id: "TRACE-007", item: "Sharing checklist is available.", status: sharingChecklist !== null && sharingChecks >= 10 ? "ready" : "blocked" },
    { id: "TRACE-008", item: "Claim traceability matrix is generated.", status: claimTraceabilityMatrix.length >= 6 ? "ready" : "blocked" },
    { id: "TRACE-009", item: "Command evidence traceability is generated.", status: commandEvidenceTraceability.length >= 8 ? "ready" : "blocked" },
    { id: "TRACE-010", item: "Final traceability interpretation should be checked manually before external release.", status: "needs-manual-work" }
  ];

  const blockedItems = traceabilityChecklist.filter((item) => item.status === "blocked");
  const readyForTraceabilityUse = capsuleReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-research-core-traceability-matrix-package-1.137.0",
    generatedAt: new Date().toISOString(),
    readyForTraceabilityUse,
    sourceResearchCoreReleaseCapsulePackage: capsulePath,
    sourceResearchCoreReleaseCapsuleDecision: capsuleDecisionPath,
    version,
    claimTraceabilityMatrix,
    commandEvidenceTraceability,
    provenanceChain,
    traceabilityChecklist,
    recommendedNextStep: readyForTraceabilityUse
      ? "use the traceability matrix as the reviewer-facing audit map from claims to files, commands, hashes, and provenance stages"
      : "complete the release capsule before generating the traceability matrix"
  };

  const decisionOut = {
    schemaVersion: "sodpub-research-core-traceability-matrix-package-decision-1.137.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForTraceabilityUse ? "research-core-traceability-matrix-package-ready" : "research-core-traceability-matrix-package-blocked",
    readyForTraceabilityUse,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: traceabilityChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    claimMappings: claimTraceabilityMatrix.length,
    commandMappings: commandEvidenceTraceability.length,
    provenanceStages: provenanceChain.length,
    traceabilityChecks: traceabilityChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const auditSummary = [
    "# SODPUB Research Core Traceability Audit Summary",
    "",
    `Version: ${version}`,
    "",
    "## Purpose",
    "",
    "This summary connects Research Core claims to release capsule evidence files, reproducibility commands, integrity hashes, and provenance stages.",
    "",
    "## Main audit statements",
    "",
    ...claimTraceabilityMatrix.map((row) => `- ${row.id}: ${row.claim}. Evidence: ${row.evidenceFile}. Limitation: ${row.limitation}`),
    "",
    "## Provenance chain",
    "",
    ...provenanceChain.map((row) => `- ${row.id}: ${row.stage}. Input: ${row.input}. Output: ${row.output}`),
    "",
    "## Interpretation rule",
    "",
    "Traceability confirms that generated Research Core materials are connected and inspectable. It does not prove real-world publication, citation, indexing, usage, or impact events.",
    ""
  ].join("\n");

  const writeCsv = async (fileName: string, rows: unknown[][]) => {
    await writeFile(path.join(outputDir, fileName), rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "research-core-traceability-matrix-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-traceability-matrix-decision.json"), JSON.stringify(decisionOut, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-release-capsule-audit-summary.md"), auditSummary, "utf-8");

  await writeCsv("research-core-claim-traceability-matrix.csv", [
    ["id", "claim", "evidenceFile", "validationSignal", "limitation"],
    ...claimTraceabilityMatrix.map((row) => [row.id, row.claim, row.evidenceFile, row.validationSignal, row.limitation])
  ]);
  await writeCsv("research-core-command-evidence-traceability.csv", [
    ["id", "command", "evidenceProduced", "expectedDecision", "reviewerUse"],
    ...commandEvidenceTraceability.map((row) => [row.id, row.command, row.evidenceProduced, row.expectedDecision, row.reviewerUse])
  ]);
  await writeCsv("research-core-artifact-provenance-chain.csv", [
    ["id", "stage", "input", "output"],
    ...provenanceChain.map((row) => [row.id, row.stage, row.input, row.output])
  ]);
  await writeCsv("research-core-traceability-checklist.csv", [
    ["id", "item", "status"],
    ...traceabilityChecklist.map((row) => [row.id, row.item, row.status])
  ]);

  console.log(JSON.stringify(decisionOut, null, 2));
  if (!readyForTraceabilityUse) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
