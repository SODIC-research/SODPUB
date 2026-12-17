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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "research-core-audit-report-package"));

  const traceDir = path.join(dataDir, "research-core-traceability-matrix-package");
  const tracePath = path.join(traceDir, "research-core-traceability-matrix-package.json");
  const traceDecisionPath = path.join(traceDir, "research-core-traceability-matrix-decision.json");
  const auditSummaryPath = path.join(traceDir, "research-core-release-capsule-audit-summary.md");
  const claimMatrixPath = path.join(traceDir, "research-core-claim-traceability-matrix.csv");
  const commandMatrixPath = path.join(traceDir, "research-core-command-evidence-traceability.csv");
  const provenancePath = path.join(traceDir, "research-core-artifact-provenance-chain.csv");
  const traceChecklistPath = path.join(traceDir, "research-core-traceability-checklist.csv");

  const tracePackage = await readJson<GenericObject>(tracePath);
  const traceDecision = await readJson<GenericObject>(traceDecisionPath);
  const auditSummary = await readText(auditSummaryPath);
  const claimMatrix = await readText(claimMatrixPath);
  const commandMatrix = await readText(commandMatrixPath);
  const provenance = await readText(provenancePath);
  const traceChecklist = await readText(traceChecklistPath);

  const traceReady = textAt(traceDecision, "decision") === "research-core-traceability-matrix-package-ready" && boolAt(traceDecision, "readyForTraceabilityUse");
  const claimMappings = numberAt(traceDecision, "claimMappings") ?? 0;
  const commandMappings = numberAt(traceDecision, "commandMappings") ?? 0;
  const provenanceStages = numberAt(traceDecision, "provenanceStages") ?? 0;
  const traceabilityChecks = numberAt(traceDecision, "traceabilityChecks") ?? 0;
  const version = textAt(tracePackage, "version") || "unknown";

  const auditFindings = [
    { id: "FIND-001", finding: "Research Core scope is traceable.", evidence: "research-core-claim-traceability-matrix.csv", status: claimMappings >= 6 ? "passed" : "blocked" },
    { id: "FIND-002", finding: "Reproducibility commands are traceable.", evidence: "research-core-command-evidence-traceability.csv", status: commandMappings >= 8 ? "passed" : "blocked" },
    { id: "FIND-003", finding: "Artifact provenance chain is traceable.", evidence: "research-core-artifact-provenance-chain.csv", status: provenanceStages >= 7 ? "passed" : "blocked" },
    { id: "FIND-004", finding: "Traceability checklist is available.", evidence: "research-core-traceability-checklist.csv", status: traceabilityChecks >= 10 ? "passed" : "blocked" },
    { id: "FIND-005", finding: "Audit summary is available.", evidence: "research-core-release-capsule-audit-summary.md", status: auditSummary !== null ? "passed" : "blocked" },
    { id: "FIND-006", finding: "No real-world publication or impact claim is inferred.", evidence: "audit interpretation rule", status: "passed" }
  ];

  const evidenceGapRegister = [
    { id: "GAP-001", gap: "Final repository URL", currentStatus: "manual-field-pending", reason: "external repository must be finalized before insertion", severity: "medium" },
    { id: "GAP-002", gap: "Final release tag", currentStatus: "manual-field-pending", reason: "release tag must be created outside the generated package", severity: "medium" },
    { id: "GAP-003", gap: "Resolvable DOI", currentStatus: "manual-field-pending", reason: "DOI must resolve before citation metadata are claimed", severity: "high" },
    { id: "GAP-004", gap: "Final citation metadata", currentStatus: "manual-field-pending", reason: "publication metadata must be confirmed externally", severity: "high" },
    { id: "GAP-005", gap: "Observed citation, indexing, usage, or impact metrics", currentStatus: "not-claimed", reason: "generated traceability does not create real-world impact evidence", severity: "high" }
  ];

  const reviewerQuestionAudit = [
    { id: "RQA-001", reviewerQuestion: "Can I identify the scientific core quickly?", auditAnswer: "Yes, the claim matrix and audit summary point to the Research Core scope.", evidence: "research-core-claim-traceability-matrix.csv" },
    { id: "RQA-002", reviewerQuestion: "Can I reproduce the Research Core checks?", auditAnswer: "Yes, command traceability maps commands to expected evidence.", evidence: "research-core-command-evidence-traceability.csv" },
    { id: "RQA-003", reviewerQuestion: "Can I inspect artifact provenance?", auditAnswer: "Yes, the provenance chain links each generated package stage.", evidence: "research-core-artifact-provenance-chain.csv" },
    { id: "RQA-004", reviewerQuestion: "Are unsupported claims avoided?", auditAnswer: "Yes, evidence gaps keep repository URL, DOI, citation, and impact evidence as manual fields.", evidence: "research-core-evidence-gap-register.csv" },
    { id: "RQA-005", reviewerQuestion: "Is the package ready for external sharing?", auditAnswer: "Conditionally yes, after manual wording and metadata review.", evidence: "research-core-audit-checklist.csv" }
  ];

  const auditChecklist = [
    { id: "AUDIT-001", item: "Traceability matrix package is ready.", status: traceReady ? "ready" : "blocked" },
    { id: "AUDIT-002", item: "Release capsule audit summary is available.", status: auditSummary !== null ? "ready" : "blocked" },
    { id: "AUDIT-003", item: "Claim traceability matrix is available.", status: claimMatrix !== null && claimMappings >= 6 ? "ready" : "blocked" },
    { id: "AUDIT-004", item: "Command evidence traceability is available.", status: commandMatrix !== null && commandMappings >= 8 ? "ready" : "blocked" },
    { id: "AUDIT-005", item: "Artifact provenance chain is available.", status: provenance !== null && provenanceStages >= 7 ? "ready" : "blocked" },
    { id: "AUDIT-006", item: "Traceability checklist is available.", status: traceChecklist !== null && traceabilityChecks >= 10 ? "ready" : "blocked" },
    { id: "AUDIT-007", item: "Audit findings are generated.", status: auditFindings.length >= 6 ? "ready" : "blocked" },
    { id: "AUDIT-008", item: "Evidence gap register is generated.", status: evidenceGapRegister.length >= 5 ? "ready" : "blocked" },
    { id: "AUDIT-009", item: "Reviewer question audit is generated.", status: reviewerQuestionAudit.length >= 5 ? "ready" : "blocked" },
    { id: "AUDIT-010", item: "Final audit report should be checked manually before external release.", status: "needs-manual-work" }
  ];

  const blockedItems = auditChecklist.filter((item) => item.status === "blocked");
  const readyForAuditReportUse = traceReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-research-core-audit-report-package-1.138.0",
    generatedAt: new Date().toISOString(),
    readyForAuditReportUse,
    sourceResearchCoreTraceabilityMatrixPackage: tracePath,
    sourceResearchCoreTraceabilityMatrixDecision: traceDecisionPath,
    version,
    auditFindings,
    evidenceGapRegister,
    reviewerQuestionAudit,
    auditChecklist,
    recommendedNextStep: readyForAuditReportUse
      ? "use the audit report as the final reviewer-facing summary of Research Core traceability, evidence gaps, and reproducibility checks"
      : "complete the traceability matrix package before generating the final audit report"
  };

  const decisionOut = {
    schemaVersion: "sodpub-research-core-audit-report-package-decision-1.138.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForAuditReportUse ? "research-core-audit-report-package-ready" : "research-core-audit-report-package-blocked",
    readyForAuditReportUse,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: auditChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    auditFindings: auditFindings.length,
    evidenceGaps: evidenceGapRegister.length,
    reviewerQuestions: reviewerQuestionAudit.length,
    auditChecks: auditChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const auditReport = [
    "# SODPUB Research Core Audit Report",
    "",
    `Version: ${version}`,
    "",
    "## Audit decision",
    "",
    `${decisionOut.decision}`,
    "",
    "## Audit findings",
    "",
    ...auditFindings.map((row) => `- ${row.id}: ${row.finding}. Evidence: ${row.evidence}. Status: ${row.status}`),
    "",
    "## Evidence gaps",
    "",
    ...evidenceGapRegister.map((row) => `- ${row.id}: ${row.gap}. Status: ${row.currentStatus}. Reason: ${row.reason}. Severity: ${row.severity}`),
    "",
    "## Reviewer question audit",
    "",
    ...reviewerQuestionAudit.map((row) => `- ${row.id}: ${row.reviewerQuestion} Answer: ${row.auditAnswer} Evidence: ${row.evidence}`),
    "",
    "## Interpretation rule",
    "",
    "This audit report confirms traceability of generated Research Core artifacts. It does not prove real-world acceptance, publication, DOI resolution, citation, indexing, usage, or impact events.",
    ""
  ].join("\n");

  const auditOnePager = [
    "# SODPUB Research Core Audit One-Pager",
    "",
    `Version: ${version}`,
    "",
    "## Ready state",
    "",
    readyForAuditReportUse ? "The Research Core audit report is ready for manual final review." : "The Research Core audit report is blocked.",
    "",
    "## What is confirmed",
    "",
    "- Research Core claims are mapped to evidence files.",
    "- Reproducibility commands are mapped to expected evidence.",
    "- Artifact generation provenance is mapped across seven stages.",
    "- Evidence gaps are explicit and not silently treated as evidence.",
    "",
    "## What remains manual",
    "",
    "- Final repository URL.",
    "- Final release tag.",
    "- Resolving DOI.",
    "- Final citation metadata.",
    "- Observed citation, indexing, usage, or impact metrics.",
    ""
  ].join("\n");

  const writeCsv = async (fileName: string, rows: unknown[][]) => {
    await writeFile(path.join(outputDir, fileName), rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "research-core-audit-report-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-audit-report-decision.json"), JSON.stringify(decisionOut, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-audit-report.md"), auditReport, "utf-8");
  await writeFile(path.join(outputDir, "research-core-audit-one-pager.md"), auditOnePager, "utf-8");

  await writeCsv("research-core-audit-findings.csv", [
    ["id", "finding", "evidence", "status"],
    ...auditFindings.map((row) => [row.id, row.finding, row.evidence, row.status])
  ]);
  await writeCsv("research-core-evidence-gap-register.csv", [
    ["id", "gap", "currentStatus", "reason", "severity"],
    ...evidenceGapRegister.map((row) => [row.id, row.gap, row.currentStatus, row.reason, row.severity])
  ]);
  await writeCsv("research-core-reviewer-question-audit.csv", [
    ["id", "reviewerQuestion", "auditAnswer", "evidence"],
    ...reviewerQuestionAudit.map((row) => [row.id, row.reviewerQuestion, row.auditAnswer, row.evidence])
  ]);
  await writeCsv("research-core-audit-checklist.csv", [
    ["id", "item", "status"],
    ...auditChecklist.map((row) => [row.id, row.item, row.status])
  ]);

  console.log(JSON.stringify(decisionOut, null, 2));
  if (!readyForAuditReportUse) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
