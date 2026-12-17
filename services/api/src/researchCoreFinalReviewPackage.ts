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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "research-core-final-review-package"));

  const auditDir = path.join(dataDir, "research-core-audit-report-package");
  const auditPackagePath = path.join(auditDir, "research-core-audit-report-package.json");
  const auditDecisionPath = path.join(auditDir, "research-core-audit-report-decision.json");
  const auditReportPath = path.join(auditDir, "research-core-audit-report.md");
  const auditOnePagerPath = path.join(auditDir, "research-core-audit-one-pager.md");
  const findingsPath = path.join(auditDir, "research-core-audit-findings.csv");
  const gapsPath = path.join(auditDir, "research-core-evidence-gap-register.csv");
  const reviewerQuestionsPath = path.join(auditDir, "research-core-reviewer-question-audit.csv");
  const checklistPath = path.join(auditDir, "research-core-audit-checklist.csv");

  const auditPackage = await readJson<GenericObject>(auditPackagePath);
  const auditDecision = await readJson<GenericObject>(auditDecisionPath);
  const auditReport = await readText(auditReportPath);
  const auditOnePager = await readText(auditOnePagerPath);
  const findings = await readText(findingsPath);
  const gaps = await readText(gapsPath);
  const reviewerQuestions = await readText(reviewerQuestionsPath);
  const auditChecklist = await readText(checklistPath);

  const auditReady = textAt(auditDecision, "decision") === "research-core-audit-report-package-ready" && boolAt(auditDecision, "readyForAuditReportUse");
  const auditFindings = numberAt(auditDecision, "auditFindings") ?? 0;
  const evidenceGaps = numberAt(auditDecision, "evidenceGaps") ?? 0;
  const reviewerQuestionCount = numberAt(auditDecision, "reviewerQuestions") ?? 0;
  const auditChecks = numberAt(auditDecision, "auditChecks") ?? 0;
  const version = textAt(auditPackage, "version") || "unknown";

  const finalReviewItems = [
    { id: "FINAL-001", area: "Research Core scope", requiredAction: "confirm that the main text presents only Execution Core, Evidence and Readiness Core, and Empirical Evaluation Core as the scientific core", owner: "author", status: "needs-manual-review" },
    { id: "FINAL-002", area: "Repository URL", requiredAction: "insert final repository URL after public or reviewer-visible repository is prepared", owner: "author", status: "pending-external-metadata" },
    { id: "FINAL-003", area: "Release tag", requiredAction: "insert final release tag after release archive is created", owner: "maintainer", status: "pending-external-metadata" },
    { id: "FINAL-004", area: "DOI", requiredAction: "insert DOI only after it resolves", owner: "maintainer", status: "pending-external-metadata" },
    { id: "FINAL-005", area: "Citation metadata", requiredAction: "insert final citation metadata only after venue or repository metadata are confirmed", owner: "author", status: "pending-external-metadata" },
    { id: "FINAL-006", area: "Impact metrics", requiredAction: "do not add citation, indexing, usage, or impact values unless observed and source-backed", owner: "author", status: "not-claimed" },
    { id: "FINAL-007", area: "Reviewer package", requiredAction: "share audit report, one-pager, traceability matrix, and release capsule together", owner: "author", status: "ready-after-manual-review" }
  ];

  const gapResolutionPlan = [
    { id: "GAPPLAN-001", gap: "final repository URL", resolutionAction: "create or expose repository and record URL", evidenceRequired: "resolving repository URL", completionRule: "URL opens and contains intended release materials" },
    { id: "GAPPLAN-002", gap: "final release tag", resolutionAction: "create version tag matching package version", evidenceRequired: "release tag in repository or archive", completionRule: "tag is immutable or archived" },
    { id: "GAPPLAN-003", gap: "resolvable DOI", resolutionAction: "mint DOI through repository or archive service", evidenceRequired: "DOI landing page", completionRule: "DOI resolves to correct artifact" },
    { id: "GAPPLAN-004", gap: "final citation metadata", resolutionAction: "update citation metadata after DOI or publication record is final", evidenceRequired: "citation file, publication page, or repository metadata", completionRule: "metadata values are externally verifiable" },
    { id: "GAPPLAN-005", gap: "observed impact metrics", resolutionAction: "collect only if needed after publication", evidenceRequired: "named source for citation, indexing, usage, or impact signal", completionRule: "metric is dated and source-backed" }
  ];

  const signOffChecklist = [
    { id: "SIGN-001", item: "Audit report package is ready.", status: auditReady ? "ready" : "blocked" },
    { id: "SIGN-002", item: "Audit report is available.", status: auditReport !== null ? "ready" : "blocked" },
    { id: "SIGN-003", item: "Audit one-pager is available.", status: auditOnePager !== null ? "ready" : "blocked" },
    { id: "SIGN-004", item: "Audit findings are available.", status: findings !== null && auditFindings >= 6 ? "ready" : "blocked" },
    { id: "SIGN-005", item: "Evidence gap register is available.", status: gaps !== null && evidenceGaps >= 5 ? "ready" : "blocked" },
    { id: "SIGN-006", item: "Reviewer question audit is available.", status: reviewerQuestions !== null && reviewerQuestionCount >= 5 ? "ready" : "blocked" },
    { id: "SIGN-007", item: "Audit checklist is available.", status: auditChecklist !== null && auditChecks >= 10 ? "ready" : "blocked" },
    { id: "SIGN-008", item: "Gap resolution plan is generated.", status: gapResolutionPlan.length >= 5 ? "ready" : "blocked" },
    { id: "SIGN-009", item: "Final review items are generated.", status: finalReviewItems.length >= 7 ? "ready" : "blocked" },
    { id: "SIGN-010", item: "Human sign-off is still required before external release.", status: "needs-manual-work" }
  ];

  const blockedItems = signOffChecklist.filter((item) => item.status === "blocked");
  const readyForFinalReview = auditReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-research-core-final-review-package-1.139.0",
    generatedAt: new Date().toISOString(),
    readyForFinalReview,
    sourceResearchCoreAuditReportPackage: auditPackagePath,
    sourceResearchCoreAuditReportDecision: auditDecisionPath,
    version,
    finalReviewItems,
    gapResolutionPlan,
    signOffChecklist,
    recommendedNextStep: readyForFinalReview
      ? "perform human sign-off, resolve external metadata gaps, and then create the public or reviewer-facing Research Core release"
      : "complete the audit report package before final review"
  };

  const decisionOut = {
    schemaVersion: "sodpub-research-core-final-review-package-decision-1.139.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForFinalReview ? "research-core-final-review-package-ready" : "research-core-final-review-package-blocked",
    readyForFinalReview,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: signOffChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    finalReviewItems: finalReviewItems.length,
    gapResolutionItems: gapResolutionPlan.length,
    signOffChecks: signOffChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const finalReviewReport = [
    "# SODPUB Research Core Final Review",
    "",
    `Version: ${version}`,
    "",
    "## Final review decision",
    "",
    `${decisionOut.decision}`,
    "",
    "## What is ready",
    "",
    "- Research Core audit report package is ready.",
    "- Audit findings, evidence gaps, reviewer questions, and audit checklist are available.",
    "- The package distinguishes generated Research Core materials from external repository, DOI, citation, and impact metadata.",
    "",
    "## Manual work before external release",
    "",
    ...finalReviewItems.map((row) => `- ${row.id}: ${row.area}. Action: ${row.requiredAction}. Owner: ${row.owner}. Status: ${row.status}`),
    "",
    "## Gap resolution plan",
    "",
    ...gapResolutionPlan.map((row) => `- ${row.id}: ${row.gap}. Action: ${row.resolutionAction}. Evidence: ${row.evidenceRequired}. Completion: ${row.completionRule}`),
    "",
    "## Interpretation rule",
    "",
    "This final review package prepares the Research Core for human sign-off. It does not itself resolve repository URL, release tag, DOI, citation metadata, or observed impact evidence.",
    ""
  ].join("\n");

  const releaseReadinessSummary = [
    "# SODPUB Research Core Release Readiness Summary",
    "",
    `Version: ${version}`,
    "",
    "## Status",
    "",
    readyForFinalReview ? "Ready for human sign-off." : "Blocked before human sign-off.",
    "",
    "## Ready artifacts",
    "",
    "- Research Core audit report.",
    "- Research Core audit one-pager.",
    "- Evidence gap register.",
    "- Reviewer question audit.",
    "- Final review items.",
    "- Gap resolution plan.",
    "",
    "## External metadata still pending",
    "",
    "- Repository URL.",
    "- Release tag.",
    "- DOI.",
    "- Citation metadata.",
    "- Observed citation, indexing, usage, or impact metrics.",
    ""
  ].join("\n");

  const writeCsv = async (fileName: string, rows: unknown[][]) => {
    await writeFile(path.join(outputDir, fileName), rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  };

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "research-core-final-review-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-final-review-decision.json"), JSON.stringify(decisionOut, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "research-core-final-review-report.md"), finalReviewReport, "utf-8");
  await writeFile(path.join(outputDir, "research-core-release-readiness-summary.md"), releaseReadinessSummary, "utf-8");

  await writeCsv("research-core-final-review-items.csv", [
    ["id", "area", "requiredAction", "owner", "status"],
    ...finalReviewItems.map((row) => [row.id, row.area, row.requiredAction, row.owner, row.status])
  ]);
  await writeCsv("research-core-gap-resolution-plan.csv", [
    ["id", "gap", "resolutionAction", "evidenceRequired", "completionRule"],
    ...gapResolutionPlan.map((row) => [row.id, row.gap, row.resolutionAction, row.evidenceRequired, row.completionRule])
  ]);
  await writeCsv("research-core-final-signoff-checklist.csv", [
    ["id", "item", "status"],
    ...signOffChecklist.map((row) => [row.id, row.item, row.status])
  ]);

  console.log(JSON.stringify(decisionOut, null, 2));
  if (!readyForFinalReview) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
