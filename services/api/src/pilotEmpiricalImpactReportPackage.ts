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
  const outputDir = path.resolve(process.argv[3] ?? path.join(dataDir, "pilot-empirical-impact-report-package"));

  const impactPath = path.join(dataDir, "pilot-empirical-impact-evidence-package", "pilot-empirical-impact-evidence-package.json");
  const impactDecisionPath = path.join(dataDir, "pilot-empirical-impact-evidence-package", "pilot-empirical-impact-evidence-package-decision.json");
  const overviewPath = path.join(dataDir, "pilot-empirical-impact-evidence-package", "pilot-impact-evidence-overview.md");
  const classesPath = path.join(dataDir, "pilot-empirical-impact-evidence-package", "pilot-impact-evidence-classes.csv");
  const observationsPath = path.join(dataDir, "pilot-empirical-impact-evidence-package", "pilot-impact-observation-register-template.csv");
  const narrativeGuardPath = path.join(dataDir, "pilot-empirical-impact-evidence-package", "pilot-impact-narrative-guard.csv");
  const checklistPath = path.join(dataDir, "pilot-empirical-impact-evidence-package", "pilot-impact-evidence-checklist.csv");

  const impactPackage = await readJson<GenericObject>(impactPath);
  const impactDecision = await readJson<GenericObject>(impactDecisionPath);
  const overviewText = await readText(overviewPath);
  const classesText = await readText(classesPath);
  const observationsText = await readText(observationsPath);
  const narrativeGuardText = await readText(narrativeGuardPath);
  const checklistText = await readText(checklistPath);

  const impactReady = textAt(impactDecision, "decision") === "pilot-empirical-impact-evidence-package-ready" && boolAt(impactDecision, "readyForImpactEvidenceCollection");
  const evidenceClasses = numberAt(impactDecision, "evidenceClasses") ?? 0;
  const observationTemplateRows = numberAt(impactDecision, "observationTemplateRows") ?? 0;
  const narrativeGuardRules = numberAt(impactDecision, "narrativeGuardRules") ?? 0;
  const impactChecks = numberAt(impactDecision, "impactChecks") ?? 0;
  const portalTitle = textAt(impactPackage, "portalTitle") || "SODPUB: Workflow-Driven Evidence Generation for Auditable Open Data Publishing";

  const reportSections = [
    { id: "IMPREP-001", section: "Identifier resolution evidence", contentSource: "impact observation register", claimLimit: "Report only observed DOI/URL resolution states from named sources." },
    { id: "IMPREP-002", section: "Indexing evidence", contentSource: "impact observation register", claimLimit: "Report only named index entries observed on specific dates." },
    { id: "IMPREP-003", section: "Citation evidence", contentSource: "impact observation register", claimLimit: "Do not report citation counts until observed from a named source." },
    { id: "IMPREP-004", section: "Artifact usage evidence", contentSource: "impact observation register", claimLimit: "Do not claim reuse or adoption without repository, issue, request, or citation evidence." },
    { id: "IMPREP-005", section: "Dissemination evidence", contentSource: "dissemination log", claimLimit: "Do not claim reach without measured or documented evidence." },
    { id: "IMPREP-006", section: "Maintenance and correction evidence", contentSource: "errata/correction gate", claimLimit: "Separate maintenance activity from scholarly impact." }
  ];

  const summaryTableTemplate = [
    { id: "SUM-001", evidenceClass: "identifier-resolution", observedSignals: "pending", sourceCount: "pending", strongestAllowedClaim: "Identifier resolution can be reported after source verification." },
    { id: "SUM-002", evidenceClass: "indexing", observedSignals: "pending", sourceCount: "pending", strongestAllowedClaim: "Indexing can be reported only per named observed index." },
    { id: "SUM-003", evidenceClass: "citation", observedSignals: "pending", sourceCount: "pending", strongestAllowedClaim: "Citation evidence is pending until observed from named sources." },
    { id: "SUM-004", evidenceClass: "artifact-usage", observedSignals: "pending", sourceCount: "pending", strongestAllowedClaim: "Artifact usage is pending until repository or reuse signals are observed." },
    { id: "SUM-005", evidenceClass: "dissemination", observedSignals: "pending", sourceCount: "pending", strongestAllowedClaim: "Dissemination can be reported as logged activity, not impact, until reach is observed." },
    { id: "SUM-006", evidenceClass: "maintenance", observedSignals: "pending", sourceCount: "pending", strongestAllowedClaim: "Maintenance events indicate stewardship, not necessarily scientific impact." }
  ];

  const reportClaimLimits = [
    { id: "CLIMIT-001", riskyClaim: "The paper has high impact.", allowedReplacement: "Impact evidence is pending unless citations, indexing, usage, or reuse signals have been observed." },
    { id: "CLIMIT-002", riskyClaim: "The dataset is widely used.", allowedReplacement: "Dataset usage can be reported only with repository analytics, citations, issues, or reuse requests." },
    { id: "CLIMIT-003", riskyClaim: "The software is adopted by the community.", allowedReplacement: "Software adoption requires observed forks, stars, downloads, issues, references, or reuse reports." },
    { id: "CLIMIT-004", riskyClaim: "The publication is broadly indexed.", allowedReplacement: "Indexing is reported per named indexing source and observation date." },
    { id: "CLIMIT-005", riskyClaim: "The dissemination reached many users.", allowedReplacement: "Dissemination is logged as an action unless reach metrics are observed." }
  ];

  const disseminationTextBlocks = [
    { id: "TEXT-001", useCase: "project website", text: "The SODPUB pilot empirical artifacts are accompanied by an impact evidence register. Observed citation, indexing, and usage signals are reported only after manual source verification." },
    { id: "TEXT-002", useCase: "research group page", text: "Post-publication monitoring separates verified evidence from pending impact signals and documents all sources used for impact claims." },
    { id: "TEXT-003", useCase: "repository README", text: "Impact and usage values remain pending until source, observation date, observed value, and evidence note or URL are recorded." }
  ];

  const reportChecklist = [
    { id: "IMPREPORT-001", item: "Impact evidence package is ready.", status: impactReady ? "ready" : "blocked" },
    { id: "IMPREPORT-002", item: "Impact overview is available.", status: overviewText !== null ? "ready" : "blocked" },
    { id: "IMPREPORT-003", item: "Impact evidence classes are available.", status: classesText !== null && evidenceClasses >= 6 ? "ready" : "blocked" },
    { id: "IMPREPORT-004", item: "Observation register template is available.", status: observationsText !== null && observationTemplateRows >= 5 ? "ready" : "blocked" },
    { id: "IMPREPORT-005", item: "Narrative guard is available.", status: narrativeGuardText !== null && narrativeGuardRules >= 5 ? "ready" : "blocked" },
    { id: "IMPREPORT-006", item: "Impact evidence checklist is available.", status: checklistText !== null && impactChecks >= 10 ? "ready" : "blocked" },
    { id: "IMPREPORT-007", item: "Impact report sections are generated.", status: reportSections.length >= 6 ? "ready" : "blocked" },
    { id: "IMPREPORT-008", item: "Summary table template is generated.", status: summaryTableTemplate.length >= 6 ? "ready" : "blocked" },
    { id: "IMPREPORT-009", item: "Observed values must be inserted manually from named sources.", status: "needs-manual-work" },
    { id: "IMPREPORT-010", item: "Final impact narrative must be checked manually before dissemination.", status: "needs-manual-work" },
    { id: "IMPREPORT-011", item: "Unobserved impact signals must remain pending.", status: "needs-manual-work" }
  ];

  const blockedItems = reportChecklist.filter((item) => item.status === "blocked");
  const readyForImpactReportPreparation = impactReady && blockedItems.length === 0;

  const packageReport = {
    schemaVersion: "sodpub-pilot-empirical-impact-report-package-1.129.0",
    generatedAt: new Date().toISOString(),
    readyForImpactReportPreparation,
    sourceImpactEvidencePackage: impactPath,
    sourceImpactEvidenceDecision: impactDecisionPath,
    portalTitle,
    reportSections,
    summaryTableTemplate,
    reportClaimLimits,
    disseminationTextBlocks,
    reportChecklist,
    recommendedNextStep: readyForImpactReportPreparation
      ? "fill observed impact values from named sources and generate a conservative impact report"
      : "complete impact evidence artifacts before preparing an impact report"
  };

  const decision = {
    schemaVersion: "sodpub-pilot-empirical-impact-report-package-decision-1.129.0",
    generatedAt: packageReport.generatedAt,
    decision: readyForImpactReportPreparation ? "pilot-empirical-impact-report-package-ready" : "pilot-empirical-impact-report-package-blocked",
    readyForImpactReportPreparation,
    blockedItems: blockedItems.map((item) => item.id),
    manualWorkRemaining: reportChecklist.filter((item) => item.status === "needs-manual-work").map((item) => item.id),
    reportSections: reportSections.length,
    summaryRows: summaryTableTemplate.length,
    claimLimitRules: reportClaimLimits.length,
    disseminationTextBlocks: disseminationTextBlocks.length,
    reportChecks: reportChecklist.length,
    recommendedNextStep: packageReport.recommendedNextStep
  };

  const reportDraft = [
    "# SODPUB Pilot Empirical Impact Report Draft",
    "",
    `Generated: ${packageReport.generatedAt}`,
    "",
    `Manuscript: ${portalTitle}`,
    "",
    "## Reporting rule",
    "",
    "This report draft intentionally keeps impact values pending until observations are entered from named sources. Do not replace pending values with estimates.",
    "",
    "## Evidence sections",
    "",
    ...reportSections.map((item) => `### ${item.section}\n\nSource: ${item.contentSource}\n\nClaim limit: ${item.claimLimit}\n`),
    ""
  ].join("\n");

  const summaryRows = [
    ["id", "evidenceClass", "observedSignals", "sourceCount", "strongestAllowedClaim"],
    ...summaryTableTemplate.map((item) => [item.id, item.evidenceClass, item.observedSignals, item.sourceCount, item.strongestAllowedClaim])
  ];

  const limitRows = [
    ["id", "riskyClaim", "allowedReplacement"],
    ...reportClaimLimits.map((item) => [item.id, item.riskyClaim, item.allowedReplacement])
  ];

  const textRows = [
    ["id", "useCase", "text"],
    ...disseminationTextBlocks.map((item) => [item.id, item.useCase, item.text])
  ];

  const checklistRows = [
    ["id", "item", "status"],
    ...reportChecklist.map((item) => [item.id, item.item, item.status])
  ];

  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, "pilot-empirical-impact-report-package.json"), JSON.stringify(packageReport, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-empirical-impact-report-package-decision.json"), JSON.stringify(decision, null, 2), "utf-8");
  await writeFile(path.join(outputDir, "pilot-impact-report-draft.md"), reportDraft, "utf-8");
  await writeFile(path.join(outputDir, "pilot-impact-summary-table-template.csv"), summaryRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-impact-report-claim-limits.csv"), limitRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-impact-dissemination-text-blocks.csv"), textRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");
  await writeFile(path.join(outputDir, "pilot-impact-report-checklist.csv"), checklistRows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n", "utf-8");

  console.log(JSON.stringify(decision, null, 2));
  if (!readyForImpactReportPreparation) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
